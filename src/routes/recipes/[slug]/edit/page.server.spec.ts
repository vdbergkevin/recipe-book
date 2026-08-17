import { describe, expect, it } from 'vitest';
import { actions } from './+page.server';

describe('recipe edit actions', () => {
	it('uses named actions for both saving and deleting', () => {
		expect(actions.default).toBeUndefined();
		expect(actions.save).toBeTypeOf('function');
		expect(actions.delete).toBeTypeOf('function');
	});
});
