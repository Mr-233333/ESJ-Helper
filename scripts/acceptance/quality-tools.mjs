import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const epubcheck = {
  version: '5.4.0',
  directory: 'epubcheck-5.4.0',
  archive: 'epubcheck-5.4.0.zip',
  url: 'https://github.com/w3c/epubcheck/releases/download/v5.4.0/epubcheck-5.4.0.zip',
  sha256: '33350c61038e71dfb3d45a76aed04bf5481e6d5500cb780f6e98db8bbd15a28c',
};

export const java = {
  version: 'Temurin 21.0.13.1+2',
  directory: 'jdk-21.0.13.1+2-jre',
  archive: 'OpenJDK21U-jre_x64_linux_hotspot_21.0.13.1_2.tar.gz',
  url: 'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13.1%2B2/OpenJDK21U-jre_x64_linux_hotspot_21.0.13.1_2.tar.gz',
  sha256: '18f44fab9065217f3ba61d0eef8a7b5f3c3713aa7293001b0d4ac10ede3850f0',
};

export const toolsDirectory = resolve(process.env.ESJ_QUALITY_TOOLS ?? join(tmpdir(), 'esj-quality-tools'));
export const sha256File = async path => createHash('sha256').update(await readFile(path)).digest('hex');
