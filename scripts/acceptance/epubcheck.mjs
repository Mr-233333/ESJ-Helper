import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { epubcheck, java, sha256File, toolsDirectory } from './quality-tools.mjs';

const run = promisify(execFile);
const severities = { fatal: 'nFatal', error: 'nError', warning: 'nWarning' };

export async function checkEpubCompliance(file, entry) {
  const details = entry.details = {
    version: epubcheck.version, java: java.version, sha256: await sha256File(file),
  };
  const temp = await mkdtemp(join(tmpdir(), 'esj-epubcheck-'));
  const resultPath = join(temp, 'validation.json');
  const start = performance.now();
  try {
    const executable = join(toolsDirectory, java.directory, 'bin', 'java');
    const jar = join(toolsDirectory, epubcheck.directory, 'epubcheck.jar');
    const exitCode = await run(executable, ['-jar', jar, file, '--json', resultPath, '--failonwarnings', '--quiet'],
      { timeout: 14_000, maxBuffer: 2 * 1024 * 1024 }).then(() => 0, error => error.code);
    details.exitCode = exitCode ?? null;
    let result;
    try {
      result = JSON.parse(await readFile(resultPath, 'utf8'));
    } catch {
      throw new Error('EPUBCheck tool failed to produce a structured result. Check the pinned setup and timeout.');
    }
    const { checker, messages } = result;
    assert(checker?.checkerVersion === epubcheck.version && Array.isArray(messages) &&
      Object.values(severities).every(key => Number.isInteger(checker[key]) && checker[key] >= 0),
    'EPUBCheck tool returned an invalid report or the wrong version');
    details.counts = Object.fromEntries(Object.entries(severities).map(([key, field]) => [key, checker[field]]));
    for (const [severity, count] of Object.entries(details.counts)) {
      assert((count > 0) === messages.some(message => message.severity?.toLowerCase() === severity),
        'EPUBCheck tool returned inconsistent severity counts');
    }
    const conforming = Object.values(details.counts).every(count => count === 0);
    assert(exitCode === (conforming ? 0 : 1), 'EPUBCheck tool exit code disagreed with the structured report');
    details.classification = conforming ? 'conformant' : 'publication';
    details.findings = messages
      .filter(message => Object.hasOwn(severities, message.severity?.toLowerCase()))
      .slice(0, 20).map(message => ({
        code: /^[A-Z]{2,4}-\d{3}(?:_[a-z0-9]+)?$/i.test(message.ID) ? message.ID : undefined,
        severity: message.severity.toLowerCase(),
        // Only expose the exact structural finding, never arbitrary publication text.
        missingNav: message.message === 'Error while parsing file: Exactly one manifest item must declare the "nav" property (number of "nav" items: 0).' || undefined,
        syntax: /\b(?:attribute|element) "[a-z][\w:.-]*" (?:not allowed here|incomplete(?:; missing required element "[a-z][\w:.-]*")?)/i
            .exec(message.message)?.[0],
        locations: (message.locations ?? []).slice(0, 4).map(location => ({
          // Only exporter-owned names and line numbers are safe for the Actions artifact.
          path: /^(?:META-INF\/container\.xml|OEBPS\/(?:package\.opf|toc\.ncx|(?:chapter\d+|contents|navigation|synopsis|cover)\.xhtml|images\/(?:img\d+|cover)\.[a-z0-9]+))$/.test(location.path)
            ? location.path : undefined,
          line: Number.isInteger(location.line) && location.line > 0 ? location.line : undefined,
          column: Number.isInteger(location.column) && location.column > 0 ? location.column : undefined,
        })),
      }));
    if (!conforming) return {
      status: 'FAIL',
      reason: 'EPUBCheck found publication problems (' + Object.entries(details.counts).map(([name, count]) => name + ' ' + count).join(', ') + ')',
    };
  } catch (error) {
    details.classification = 'tool';
    throw error;
  } finally {
    details.validationMs = Math.round(performance.now() - start);
    await rm(temp, { recursive: true, force: true });
  }
}
