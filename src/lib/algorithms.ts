import type { Algorithm } from './custom.d';

/**
 * Whitelist of supported JWT signing algorithms.
 *
 * The insecure `none` algorithm is intentionally excluded because it disables
 * signature verification and allows authentication bypass.
 */
export const SUPPORTED_ALGORITHMS = [
	'HS256',
	'HS384',
	'HS512',
	'RS256',
	'RS384',
	'RS512',
	'ES256',
	'ES384',
	'ES512',
	'PS256',
	'PS384',
	'PS512',
] as const satisfies readonly Algorithm[];
