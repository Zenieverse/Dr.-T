import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ARCHIVE_PROJECTS,
  CHRONICLE_CATEGORIES,
  CHRONICLE_CHAPTERS,
  CHRONICLE_STATUSES,
  deriveChronicleStats,
} from '../src/components/chronicle/archiveData';

function run() {
  let checks = 0;
  const pass = (label: string) => {
    checks += 1;
    console.log(`✓ ${label}`);
  };

  // 1. Minimum documented projects and unique IDs / accession numbers
  assert.ok(ARCHIVE_PROJECTS.length >= 9, 'Expected at least 9 documented 2026 projects');
  pass(`Archive contains ${ARCHIVE_PROJECTS.length} documented entries`);

  const ids = new Set(ARCHIVE_PROJECTS.map((p) => p.id));
  assert.equal(ids.size, ARCHIVE_PROJECTS.length, 'Project IDs must be unique');
  pass('All project IDs are unique');

  const accessions = new Set(ARCHIVE_PROJECTS.map((p) => p.accessionNumber));
  assert.equal(accessions.size, ARCHIVE_PROJECTS.length, 'Accession numbers must be unique');
  pass('All accession numbers are unique');

  // 2. Required fields, honest status values, valid categories, valid URLs, image presence
  for (const project of ARCHIVE_PROJECTS) {
    assert.ok(project.title.trim().length > 0, `Missing title for ${project.id}`);
    assert.ok(project.summary.trim().length > 20, `Summary too short for ${project.id}`);
    assert.ok(
      CHRONICLE_STATUSES.includes(project.status),
      `Invalid status "${project.status}" for ${project.id}`
    );
    assert.ok(project.categories.length >= 1, `Missing categories for ${project.id}`);
    for (const cat of project.categories) {
      assert.ok(
        CHRONICLE_CATEGORIES.includes(cat),
        `Invalid category "${cat}" for ${project.id}`
      );
    }
    assert.ok(project.evidencePaths.length >= 1, `Missing evidence paths for ${project.id}`);
    assert.ok(project.milestones.length >= 1, `Missing milestones for ${project.id}`);
    assert.ok(
      project.limitationDisclosure.trim().length > 10,
      `Missing limitation disclosure for ${project.id}`
    );

    for (const link of project.links) {
      const parsed = new URL(link.url);
      assert.equal(parsed.protocol, 'https:', `Link must use HTTPS: ${link.url}`);
    }

    if (project.image) {
      const rel = project.image.replace(/^\.\//, '');
      const fullPath = path.resolve(process.cwd(), 'public', rel);
      assert.ok(fs.existsSync(fullPath), `Missing image asset: ${fullPath}`);
    }
  }
  pass('All entries have verified fields, statuses, categories, HTTPS links, and image assets');

  // 3. Every project is referenced in a chronological chapter
  const chapterProjectIds = new Set(CHRONICLE_CHAPTERS.flatMap((c) => c.projectIds));
  for (const project of ARCHIVE_PROJECTS) {
    assert.ok(
      chapterProjectIds.has(project.id),
      `Project "${project.id}" is missing from CHRONICLE_CHAPTERS`
    );
  }
  pass('Every project is anchored in a chronological chapter');

  // 4. Derived statistics match actual array counts
  const stats = deriveChronicleStats(ARCHIVE_PROJECTS);
  assert.equal(stats.totalProjects, ARCHIVE_PROJECTS.length);
  assert.equal(
    stats.totalMilestones,
    ARCHIVE_PROJECTS.reduce((s, p) => s + p.milestones.length, 0)
  );
  assert.equal(
    stats.statusCounts.reduce((s, r) => s + r.count, 0),
    ARCHIVE_PROJECTS.length
  );
  assert.equal(stats.distinctCategoriesCovered, 7, 'All 7 required categories should be covered');
  pass('Derived statistics match archive data and cover all 7 categories');

  // 5. Key required repository link for PIANIST — Touch Grass
  const pianist = ARCHIVE_PROJECTS.find((p) => p.id === 'pianist-touch-grass');
  assert.ok(pianist, 'PIANIST — Touch Grass entry must exist');
  assert.ok(
    pianist.links.some((l) => l.url === 'https://github.com/Zenieverse/pianist-touch-grass'),
    'PIANIST GitHub link must match specification'
  );
  pass('PIANIST — Touch Grass repository link verified');

  // 6. Confirm zero API-key UI inputs or hardcoded Gemini keys inside Chronicle components
  const chronicleDir = path.resolve(process.cwd(), 'src/components/chronicle');
  for (const file of fs.readdirSync(chronicleDir)) {
    if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
    const text = fs.readFileSync(path.join(chronicleDir, file), 'utf8');
    assert.ok(!/AIza[0-9A-Za-z\-_]{20,}/.test(text), `Potential API key leak in ${file}`);
    assert.ok(
      !/type=["']password["']/.test(text),
      `Unexpected password/API-key input field in ${file}`
    );
  }
  pass('Zero hardcoded API keys or key-entry input fields in Chronicle UI');

  console.log(`\nChronicle verification passed (${checks}/${checks} checks).`);
}

run();
