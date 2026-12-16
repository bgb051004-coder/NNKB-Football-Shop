import assert from 'node:assert/strict';
import test from 'node:test';
import {
  changePasswordSchema,
  registerSchema,
} from '../src/modules/auth/auth.validation.js';

const validRegistration = {
  fullName: ' Nguyen Van A ',
  email: ' Customer@Example.com ',
  password: 'example123',
};

test('registration trims the name and normalizes email', () => {
  const result = registerSchema.safeParse(validRegistration);

  assert.equal(result.success, true);
  assert.equal(result.data.fullName, 'Nguyen Van A');
  assert.equal(result.data.email, 'customer@example.com');
});

test('registration rejects password policy and phone violations', () => {
  for (const password of ['short1', '12345678', 'abcdefgh']) {
    assert.equal(
      registerSchema.safeParse({ ...validRegistration, password }).success,
      false
    );
  }

  assert.equal(
    registerSchema.safeParse({ ...validRegistration, phone: '1234567890' }).success,
    false
  );
});

test('password change rejects mismatched confirmation', () => {
  const result = changePasswordSchema.safeParse({
    currentPassword: 'oldExample123',
    newPassword: 'newExample456',
    confirmNewPassword: 'different456',
  });

  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) =>
    issue.path.includes('confirmNewPassword')
  ));
});

test('registration rejects unexpected client-supplied account fields', () => {
  const result = registerSchema.safeParse({
    ...validRegistration,
    role: 'ADMIN',
  });

  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) =>
    issue.code === 'unrecognized_keys'
  ));
});
