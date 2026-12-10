import assert from 'node:assert/strict';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { declaredVersions } from './build.mjs';
import { validateCandidate, validateCircleRun, validateReport } from './report-contract.mjs';
import { validateBetaBundle } from './beta-contract.mjs';
import { candidateRole } from './candidate.mjs';

const api = 'https://circleci.com/api/v2';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const remoteLimit = 900_000;
const waiting = new Set(['created', 'setup', 'queued', 'pending', 'running', 'failing']);
const finished = new Set(['success', 'failed', 'canceled', 'cancelled', 'errored', 'error', 'unauthorized', 'not_run', 'infrastructure_fail']);

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

async function responseJson(response, label) {
  const parts = [];
  let bytes = 0;
  try {
    for await (const data of response.body ?? []) {
      bytes += data.length;
      requireCondition(bytes <= 512 * 1024, label + ' exceeds the JSON size limit');
      parts.push(data);
    }
    return JSON.parse(Buffer.concat(parts, bytes));
  } catch {
    throw new Error(label + ' did not contain valid bounded JSON');
  }
}

function trustedArtifact(value) {
  const url = new URL(value);
  const host = url.hostname;
  requireCondition(url.protocol === 'https:' && !url.port && !url.username && !url.password &&
    (host === 'circleci.com' || host.endsWith('.circle-artifacts.com') ||
      host.endsWith('.amazonaws.com') || host.endsWith('.cloudfront.net') || host === 'circle-artifacts.com'),
  'Unexpected CircleCI artifact download host');
  return url;
}

export async function dispatchCircle({ token, slug, definition, git, versions, candidateSha, remote,
  suite = 'alpha', role = 'alpha',
  fetcher = fetch, interval = 8_000, signal = AbortSignal.timeout(remoteLimit) }) {
  requireCondition(token && /^circleci\/[\w-]+\/[\w-]+$/.test(slug ?? '') && uuid.test(definition ?? ''),
    'CircleCI secret or project/pipeline variables are missing or invalid');
  requireCondition(git.branch === 'dev' && /^[a-f0-9]{40}$/.test(git.sha), 'CircleCI requires a trusted dev commit');
  const projectPath = '/project/' + slug;
  const extended = suite !== 'alpha';
  const workflowName = suite + '-online';
  let workflow;
  async function send(label, url, { method = 'GET', body, authenticated = false, cleanup = false } = {}) {
    try {
      const deadline = AbortSignal.timeout(cleanup ? 7_000 : 18_000);
      return await fetcher(url, { method, redirect: 'manual', signal: cleanup ? deadline : AbortSignal.any([deadline, signal]),
        headers: { Accept: 'application/json', ...(authenticated ? { 'Circle-Token': token } : {}),
          ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
    } catch {
      throw new Error(label + (signal.aborted ? ' interrupted by the relay deadline or cancellation' : ' request failed or timed out'));
    }
  }
  async function call(label, path, options = {}) {
    const response = await send(label, api + path, { ...options, authenticated: true });
    if (response.status === 404 && options.awaitRegistration) return null;
    requireCondition(response.ok, label + ' returned HTTP ' + response.status);
    return options.cleanup ? undefined : responseJson(response, label);
  }
  async function artifact(url) {
    for (let hops = 0; hops < 5; hops++) {
      const target = trustedArtifact(url);
      // Credentials are permitted only on the initial CircleCI API or artifact host.
      const authenticated = hops === 0 && ['circleci.com', 'output.circle-artifacts.com'].includes(target.hostname);
      const response = await send('CircleCI report download', target.href, { authenticated });
      if (response.ok) return responseJson(response, 'CircleCI report');
      const redirect = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && redirect) {
        await response.body?.cancel();
        url = new URL(redirect, target).href;
        continue;
      }
      throw new Error('CircleCI report download returned HTTP ' + response.status);
    }
    throw new Error('CircleCI report download exceeded its redirect limit');
  }
  try {
    const project = await call('CircleCI project authentication', projectPath);
    requireCondition(project.slug === slug || project.id === slug.split('/').at(-1), 'CircleCI authenticated project identity mismatch');
    remote.authenticated = true;
    const pipeline = await call('CircleCI pipeline trigger', projectPath + '/pipeline/run', {
      method: 'POST', body: { definition_id: definition, config: { branch: 'dev' }, checkout: { branch: 'dev' },
        parameters: suite === 'stable' ? { stable_acceptance: true } :
          extended ? { beta_acceptance: role } : { online_acceptance: true } },
    });
    requireCondition(uuid.test(pipeline.id ?? ''), 'CircleCI did not return a valid Pipeline run ID');
    remote.pipelineId = pipeline.id;
    if (Number.isSafeInteger(pipeline.number)) remote.pipelineNumber = pipeline.number;
    const triggeredAt = performance.now();
    console.log('CircleCI triggered pipeline ' + remote.pipelineId);
    let registrationPolls = 0;
    while (!signal.aborted) {
      const awaitRegistration = !workflow && registrationPolls++ < 5;
      const workflows = await call('CircleCI workflow listing', '/pipeline/' + pipeline.id + '/workflow', { awaitRegistration });
      if (!workflows) {
        remote.registration404s = (remote.registration404s ?? 0) + 1;
        await delay(interval, undefined, { signal });
        continue;
      }
      const matching = workflows.items.filter(item => item.name === workflowName);
      requireCondition(matching.length <= 1, 'CircleCI returned duplicate ' + workflowName + ' workflows');
      workflow = matching[0];
      if (workflow) {
        requireCondition(uuid.test(workflow.id ?? '') && workflow.pipeline_id === pipeline.id, 'CircleCI workflow belongs to a different pipeline');
        remote.workflowId = workflow.id;
        remote.workflowUrl = 'https://app.circleci.com/workflow/' + workflow.id;
        remote.status = workflow.status;
        if (!waiting.has(workflow.status)) break;
      } else {
        const current = await call('CircleCI pipeline status', '/pipeline/' + pipeline.id, { awaitRegistration });
        requireCondition(!current?.errors?.length && current?.state !== 'errored', 'CircleCI could not compile or start the triggered pipeline');
      }
      await delay(interval, undefined, { signal });
    }
    requireCondition(workflow && finished.has(workflow.status), 'CircleCI workflow did not reach a recognized terminal state');
    remote.remoteWaitMs = Math.round(performance.now() - triggeredAt);
    requireCondition(['success', 'failed'].includes(workflow.status), 'CircleCI workflow ended with status ' + workflow.status);
    const current = await call('CircleCI pipeline revision', '/pipeline/' + pipeline.id);
    if (current.vcs?.revision) requireCondition(current.vcs.revision === git.sha, 'CircleCI checked out a different dev revision');
    const jobs = await call('CircleCI workflow jobs', '/workflow/' + workflow.id + '/job');
    const matching = jobs.items.filter(job => job.name === 'online-acceptance' && job.type === 'build');
    requireCondition(matching.length === 1, 'CircleCI workflow did not uniquely identify the online acceptance job');
    const [listed] = matching;
    requireCondition(uuid.test(listed.id ?? ''), 'CircleCI workflow did not return a valid job ID');
    // The workflow listing can use a different project slug for GitHub App integrations.
    // The job metadata API identifies the project, pipeline and workflow by immutable IDs.
    const job = await call('CircleCI job identity', '/jobs/' + listed.id);
    requireCondition(job.id === listed.id && job.project_id === slug.split('/').at(-1) &&
      job.pipeline_id === pipeline.id && job.workflow_id === workflow.id &&
      job.name === 'online-acceptance' && job.job_number === listed.job_number &&
      Number.isSafeInteger(job.job_number) && job.job_number > 0, 'CircleCI job identity mismatch');
    requireCondition(['success', 'failed'].includes(job.status), 'CircleCI acceptance job ended with status ' + job.status);
    remote.jobId = job.id;
    remote.jobNumber = job.job_number;
    const number = remote.pipelineNumber ?? workflow.pipeline_number;
    if (Number.isSafeInteger(number)) {
      remote.pipelineUrl = 'https://app.circleci.com/pipelines/' + slug + '/' + number;
      remote.jobUrl = remote.pipelineUrl + '/workflows/' + workflow.id + '/jobs/' + job.job_number;
    }
    remote.jobStatus = job.status;
    if (Number.isFinite(Date.parse(job.started_at))) remote.jobStartedAt = job.started_at;
    if (Number.isFinite(Date.parse(job.stopped_at))) remote.jobFinishedAt = job.stopped_at;
    const files = await call('CircleCI artifact listing', projectPath + '/' + job.job_number + '/artifacts');
    const reports = files.items.filter(file => file.path === workflowName + '.json');
    requireCondition(reports.length === 1, 'CircleCI report artifact is missing or duplicated');
    const report = await artifact(reports[0].url);
    const identity = { git, versions, platform: 'CircleCI' };
    const result = extended ? validateBetaBundle(report, { ...identity, mode: 'online', role, sha: candidateSha })
      : validateReport(report, { ...identity, mode: 'site-online' });
    validateCircleRun(extended ? report.alpha : report, remote);
    if (!extended) validateCandidate(report.candidate, versions.alpha, candidateSha, result === 'PASS');
    requireCondition(job.status === (result === 'PASS' ? 'success' : 'failed'), 'CircleCI job status disagrees with report conclusion');
    console.log('CircleCI acceptance report verified for ' + remote.workflowId + ', job ' + remote.jobNumber);
    return report;
  } finally {
    if (signal.aborted && remote.workflowId && waiting.has(workflow?.status)) {
      try { await call('CircleCI workflow cancellation', '/workflow/' + remote.workflowId + '/cancel', { method: 'POST', cleanup: true }); }
      catch { remote.cleanup = 'CircleCI did not confirm cancellation'; }
    }
  }
}

async function main() {
  const remote = {};
  const start = performance.now();
  const stop = new AbortController();
  for (const event of ['SIGINT', 'SIGTERM']) process.once(event, () => stop.abort());
  const output = process.env.ESJ_CIRCLE_REPORT;
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const suite = process.env.ESJ_CIRCLE_SUITE ?? 'alpha';
  try {
    assert(output && process.env.GITHUB_EVENT_NAME === 'workflow_dispatch', 'CircleCI relay requires a manually dispatched workflow');
    assert(['alpha', 'beta', 'stable'].includes(suite));
    const role = candidateRole();
    const candidateSha = suite !== 'alpha' ? process.env.ESJ_CANDIDATE_SHA :
      createHash('sha256').update(readFileSync(join(root, 'ESJ-Helper.alpha.user.js'))).digest('hex');
    assert(/^[0-9a-f]{64}$/.test(candidateSha ?? ''), 'Missing candidate build SHA-256');
    const report = await dispatchCircle({ token: process.env.CIRCLECI_TOKEN, slug: process.env.CIRCLECI_PROJECT_SLUG,
      definition: process.env.CIRCLECI_PIPELINE_ID, git: { branch: process.env.GITHUB_REF_NAME, sha: process.env.GITHUB_SHA },
      versions: declaredVersions(root), candidateSha, suite, role,
      remote, signal: AbortSignal.any([stop.signal, AbortSignal.timeout(
        { alpha: remoteLimit, beta: 1_380_000, stable: 1_620_000 }[suite])]) });
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
    appendFileSync(process.env.GITHUB_OUTPUT, 'report=' + JSON.stringify(report) + '\n');
    process.exitCode = { PASS: 0, BLOCKED: 2 }[report.conclusion] ?? 1;
  } catch (error) {
    remote.error = stop.signal.aborted ? 'CircleCI relay canceled' : error.name === 'AbortError' || error.name === 'TimeoutError'
      ? 'CircleCI relay reached its deadline' : error.message.split('\n')[0].slice(0, 250);
    console.error(remote.error);
    process.exitCode = 1;
  } finally {
    remote.durationMs = Math.round(performance.now() - start);
    if (output) writeFileSync(join(dirname(output), suite + '-circle-dispatch.json'), JSON.stringify(remote, null, 2) + '\n');
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'remote=' + JSON.stringify(remote) + '\n');
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
