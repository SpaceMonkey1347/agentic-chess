import { join } from 'node:path'

// Which .env files each mode loads. Node's loader never overwrites a value
// that is already set, so the first file to define a key wins — hence the
// most-specific file first. Real environment variables always win, and a
// missing file is ignored.
const FILES = {
    development: ['.env.local', '.env.development'],
    production: ['.env'],
}

/** Load the .env files for `mode`; call before anything reads process.env. */
export function loadEnv(mode = 'development') {
    for (const file of FILES[mode] ?? FILES.development) {
        try {
            process.loadEnvFile(join(import.meta.dirname, file))
        } catch (err) {
            if (err.code !== 'ENOENT') {
                throw err
            }
        }
    }
}
