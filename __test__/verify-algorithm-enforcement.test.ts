import { sign } from '../src/lib/signing-token';
import { verify, setDefaultVerifyOptions } from '../src/lib/verify-token';
import { VerifyTokenOptions } from '../src/lib/custom';

const secret = 'SupperPass123';

const createUnsignedToken = (payload: Record<string, unknown>): string => {
	const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
	const body = Buffer.from(JSON.stringify(payload)).toString('base64url');

	return `${header}.${body}.`;
};

describe('> Security: Verify Algorithm Enforcement', () => {
	describe('>> "verify" enforces the secure algorithm whitelist.', () => {
		it('01. Should reject the "none" algorithm in verify options.', async () => {
			const token = createUnsignedToken({ userId: 123 });
			const options = { algorithms: ['none'] } as unknown as VerifyTokenOptions;
			const error = await verify({ token, secret, options }).catch((err) => err);

			expect(error).toBeDefined();
			expect(String(error)).toContain('Parameter Validation Error');
		});

		it('02. Should reject algorithms that are not whitelisted.', async () => {
			const token = (await sign({ payload: { userId: 123 }, secret })) as string;
			const options = { algorithms: ['invalid'] } as unknown as VerifyTokenOptions;
			const error = await verify({ token, secret, options }).catch((err) => err);

			expect(error).toBeDefined();
			expect(String(error)).toContain('Parameter Validation Error');
		});

		it('03. Should require at least one algorithm when verify options are provided.', async () => {
			const token = (await sign({ payload: { userId: 123 }, secret })) as string;
			const error = await verify({ token, secret, options: {} }).catch((err) => err);

			expect(error).toBeDefined();
			expect(String(error)).toContain('algorithms');
		});

		it('04. Should reject an empty algorithms list.', async () => {
			const token = (await sign({ payload: { userId: 123 }, secret })) as string;
			const error = await verify({
				token,
				secret,
				options: { algorithms: [] },
			}).catch((err) => err);

			expect(error).toBeDefined();
			expect(String(error)).toContain('algorithms');
		});

		it('05. Should reject a forged token using the "none" algorithm when no options are provided.', async () => {
			const token = createUnsignedToken({ userId: 123 });

			await expect(verify({ token, secret })).rejects.toThrow();
		});

		it('06. Should verify a token signed with an allowed algorithm.', async () => {
			const token = (await sign({ payload: { userId: 123 }, secret })) as string;
			const decoded = await verify({
				token,
				secret,
				options: { algorithms: ['HS256'] },
			});

			expect(decoded).toHaveProperty('userId', 123);
		});
	});

	describe('>> "setDefaultVerifyOptions" enforces the secure algorithm whitelist.', () => {
		it('01. Should reject the "none" algorithm.', () => {
			expect(() => setDefaultVerifyOptions({ algorithms: ['none'] } as unknown as VerifyTokenOptions)).toThrow(
				/Parameter Validation Error/,
			);
		});

		it('02. Should reject algorithms that are not whitelisted.', () => {
			expect(() => setDefaultVerifyOptions({ algorithms: ['invalid'] } as unknown as VerifyTokenOptions)).toThrow(
				/Parameter Validation Error/,
			);
		});

		it('03. Should require at least one algorithm.', () => {
			expect(() => setDefaultVerifyOptions({})).toThrow(/algorithms/);
		});

		it('04. Should reject an empty algorithms list.', () => {
			expect(() => setDefaultVerifyOptions({ algorithms: [] })).toThrow(/algorithms/);
		});

		it('05. Should accept whitelisted algorithms.', () => {
			expect(() => setDefaultVerifyOptions({ algorithms: ['HS256', 'RS256'] })).not.toThrow();
		});
	});
});
