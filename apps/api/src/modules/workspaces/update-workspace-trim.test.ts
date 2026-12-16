import assert from "node:assert/strict";
import test from "node:test";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { UpdateWorkspaceDto } from "./dto/workspace.dto.js";

async function check(payload: object) {
  const dto = plainToInstance(UpdateWorkspaceDto, payload);
  return { dto, errors: await validate(dto) };
}

test("rejects a whitespace-only name", async () => {
  const { errors } = await check({ name: "   " });
  assert.equal(errors[0]?.property, "name");
});

test("trims a valid name", async () => {
  const { dto, errors } = await check({ name: "  My workspace  " });
  assert.equal(errors.length, 0);
  assert.equal(dto.name, "My workspace");
});

test("still allows the name to be omitted and the description cleared", async () => {
  const { dto, errors } = await check({ description: "   " });
  assert.equal(errors.length, 0);
  assert.equal(dto.description, "");
});
