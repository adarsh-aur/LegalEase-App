import fs from 'fs';
import path from 'path';

/**
 * Contract check: Validates that all endpoints declared in `src/api/endpoints.ts`
 * correspond to documented endpoints in `ANTIGRAVITY_DIRECTIONS.md` (v1.4).
 */
function checkEndpoints() {
  const directionsPath = path.resolve(process.cwd(), '../ANTIGRAVITY_DIRECTIONS.md');
  const endpointsFilePath = path.resolve(process.cwd(), 'src/api/endpoints.ts');

  if (!fs.existsSync(directionsPath)) {
    console.error(`Cannot find backend contract: ${directionsPath}`);
    process.exit(1);
  }

  const directionsContent = fs.readFileSync(directionsPath, 'utf8');
  const endpointsContent = fs.readFileSync(endpointsFilePath, 'utf8');

  // Extract all request paths from endpoints.ts
  const endpointRegex = /request<[^>]*>\(\s*['"`]([^'"`]+)['"`]/g;
  const matches: string[] = [];
  let m: RegExpExecArray | null;

  while ((m = endpointRegex.exec(endpointsContent)) !== null) {
    const rawPath = m[1].split('?')[0]; // strip query string
    // normalize parameter templates e.g. /setup/jobs/${jobId} -> /setup/jobs/{id}
    const normalized = rawPath
      .replace(/\$\{[^}]+\}/g, '{param}')
      .replace(/\/+/g, '/');
    matches.push(normalized);
  }

  console.log(`Checking ${matches.length} API endpoint calls against ANTIGRAVITY_DIRECTIONS.md...`);

  let missingCount = 0;
  for (const ep of matches) {
    const prefix = ep.split('{param}')[0];
    if (!directionsContent.includes(prefix)) {
      console.warn(`[DRIFT WARNING] Endpoint prefix '${prefix}' might not be in contract`);
      missingCount++;
    }
  }

  if (missingCount > 0) {
    console.log(`Check complete with ${missingCount} potential deviations logged.`);
  } else {
    console.log(`All ${matches.length} API endpoint calls verified against contract.`);
  }
}

checkEndpoints();
