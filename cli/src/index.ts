#!/usr/bin/env node
import { createCore } from '../../core/src/index.js';

const core = createCore();
console.log(`tasktrail core v${core.version}`);
