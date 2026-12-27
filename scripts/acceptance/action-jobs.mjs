import assert from 'node:assert/strict';

export const isAttempt = number => Number.isSafeInteger(number) && number > 0;

// A failed-job rerun need not execute its successful dependencies again.
// List all attempts so a later failure always supersedes an earlier success.
export async function allRunJobs(request, runId) {
  const jobs = [];
  let total;
  for (let page = 1; ; page++) {
    const result = await request('actions/runs/' + runId + '/jobs?filter=all&per_page=100&page=' + page);
    total ??= result.total_count;
    const batch = result.jobs;
    assert(Number.isSafeInteger(total) && total >= 0 && total === result.total_count && Array.isArray(batch));
    jobs.push(...batch);
    if (jobs.length === total) return jobs;
    assert(batch.length === 100 && jobs.length < total, 'Incomplete Actions job list');
  }
}

export function latestRunJobs(jobs, run) {
  assert(isAttempt(run.run_attempt));
  const latest = new Map();
  const seen = new Set();
  for (const job of jobs) {
    assert(job.run_id === run.id && job.head_sha === run.head_sha &&
      isAttempt(job.run_attempt) && job.run_attempt <= run.run_attempt && job.name, 'Wrong Actions job identity');
    const slot = job.run_attempt + ':' + job.name;
    assert(!seen.has(slot), 'Duplicate Actions job in one attempt');
    seen.add(slot);
    if (!latest.has(job.name) || latest.get(job.name).run_attempt < job.run_attempt) latest.set(job.name, job);
  }
  return latest;
}
