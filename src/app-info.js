import fs from "node:fs";

/**
 * Reads `name` and `version` from a package.json file.
 *
 * Values are returned unchanged: no trimming and no semver checks.
 * A whitespace-only string counts as non-empty.
 *
 * @param {string} filePath Path to package.json.
 * @returns {{ name: string, version: string }} A new object with only those two fields.
 * @throws {Error} With a message naming `filePath` if the file cannot be read,
 *   cannot be parsed, is not a JSON object, or has a missing, empty or non-string
 *   `name` or `version`.
 */
export function loadAppInfo(filePath) {
  let text;
  try {
    text = fs.readFileSync(filePath, "utf8");
  } catch (err) {
    throw new Error(`Cannot read ${filePath}: ${err.message}`, { cause: err });
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error(`Cannot parse ${filePath}: ${err.message}`, { cause: err });
  }

  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(`Invalid ${filePath}: expected a JSON object`);
  }

  for (const field of ["name", "version"]) {
    if (typeof data[field] !== "string" || data[field] === "") {
      throw new Error(`Invalid ${filePath}: "${field}" must be a non-empty string`);
    }
  }

  return { name: data.name, version: data.version };
}
