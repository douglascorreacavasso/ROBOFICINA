import assert from 'node:assert/strict';import {makeFixture,assertChecks} from './fixture.mjs';const r=assertChecks(makeFixture());assert.equal(r.poses,25);assert.equal(r.topology,25);console.log(r)
