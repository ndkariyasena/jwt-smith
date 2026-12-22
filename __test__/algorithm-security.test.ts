import { sign, setDefaultSignOptions } from '../src/lib/signing-token';
import { verify, setDefaultVerifyOptions } from '../src/lib/verify-token';
import { SignTokenOptions, VerifyTokenOptions } from '../src/lib/custom';

const secret = 'SupperPass123';

const createUnsignedToken = (payload: Record<string, unknown>): string => {
	const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
	const body = Buffer.from(JSON.stringify(payload)).toString('base64url');

	return `${header}.${body}.`;
};

describe('> Security: Algorithm Whitelist', () => {
	describe('>> "sign" rejects insecure and unknown algorithms.', () => {
		it('01. Should reject the "none" algorithm.', async () => {
			const error = await sign({
				payload: { userId: 123 },
				secret,
				options: { algorithm: 'none' } as unknown as SignTokenOptions,
			}).catch((err) => err);

			expect(error).toBeDefined();
			expect(String(error)).toContain('Parameter Validation Error');
		});

		it('02. Should reject algorithms that are not whitelisted.', async () => {
			for (const algorithm of ['invalid', 'HS256none', 'custom']) {
				const error = await sign({
					payload: { userId: 123 },
					secret,
					options: { algorithm } as unknown as SignTokenOptions,
				}).catch((err) => err);

				expect(error).toBeDefined();
				expect(String(error)).toContain('Parameter Validation Error');
			}
		});

		it('03. Should default to HS256 when no algorithm is provided.', async () => {
			const token = await sign({ payload: { userId: 123 }, secret, options: {} });
			const decoded = await verify({ token: token as string, secret });

			expect(decoded).toHaveProperty('userId', 123);
		});

		it('04. Should allow all HMAC algorithms with a shared secret.', async () => {
			for (const algorithm of ['HS256', 'HS384', 'HS512'] as const) {
				const token = await sign({ payload: { userId: 123 }, secret, options: { algorithm } });
				const decoded = await verify({
					token: token as string,
					secret,
					options: { algorithms: [algorithm] },
				});

				expect(decoded).toHaveProperty('userId', 123);
			}
		});
	});

	describe('>> "setDefaultSignOptions" rejects insecure and unknown algorithms.', () => {
		it('01. Should reject the "none" algorithm.', () => {
			expect(() => setDefaultSignOptions({ algorithm: 'none' } as unknown as SignTokenOptions)).toThrow(
				/Parameter Validation Error/,
			);
		});

		it('02. Should reject algorithms that are not whitelisted.', () => {
			expect(() => setDefaultSignOptions({ algorithm: 'invalid' } as unknown as SignTokenOptions)).toThrow(
				/Parameter Validation Error/,
			);
		});
	});

	describe('>> "verify" rejects unsigned tokens and insecure algorithm options.', () => {
		it('01. Should reject a forged token using the "none" algorithm.', async () => {
			const token = createUnsignedToken({ userId: 123 });

			await expect(verify({ token, secret })).rejects.toThrow();
		});

		it('02. Should reject the "none" algorithm in verify options.', async () => {
			const token = createUnsignedToken({ userId: 123 });
			const options = { algorithms: ['none'] } as unknown as VerifyTokenOptions;
			const error = await verify({ token, secret, options }).catch((err) => err);

			expect(error).toBeDefined();
			expect(String(error)).toContain('Parameter Validation Error');
		});

		it('03. Should reject algorithms that are not whitelisted in verify options.', async () => {
			const token = await sign({ payload: { userId: 123 }, secret });
			const options = { algorithms: ['invalid'] } as unknown as VerifyTokenOptions;
			const error = await verify({ token: token as string, secret, options }).catch((err) => err);

			expect(error).toBeDefined();
			expect(String(error)).toContain('Parameter Validation Error');
		});

		it('04. Should require at least one algorithm when verify options are provided.', async () => {
			const token = await sign({ payload: { userId: 123 }, secret });
			const error = await verify({ token: token as string, secret, options: {} }).catch((err) => err);

			expect(error).toBeDefined();
			expect(String(error)).toContain('algorithms');
		});

		it('05. Should reject an empty algorithms list.', async () => {
			const token = await sign({ payload: { userId: 123 }, secret });
			const error = await verify({
				token: token as string,
				secret,
				options: { algorithms: [] },
			}).catch((err) => err);

			expect(error).toBeDefined();
			expect(String(error)).toContain('algorithms');
		});

		it('06. Should reject a token whose header algorithm does not match the allowed algorithm.', async () => {
			const forgedToken = createUnsignedToken({ userId: 123 });

			await expect(verify({ token: forgedToken, secret, options: { algorithms: ['HS256'] } })).rejects.toThrow();
		});
	});

	describe('>> "setDefaultVerifyOptions" enforces the algorithm whitelist.', () => {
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
