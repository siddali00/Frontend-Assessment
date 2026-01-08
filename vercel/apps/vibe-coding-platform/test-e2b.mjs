// test-e2b.mjs - Direct e2b test
import { Sandbox } from 'e2b';

async function test() {
  try {
    console.log('Creating e2b sandbox...');
    const sandbox = await Sandbox.create();
    console.log('✓ Sandbox created, ID:', sandbox.sandboxId);

    console.log('Executing code...');
    const result = await sandbox.exec({
      cmd: ['node', '-e', "console.log('hello from e2b'); console.error('warning')"],
    });
    console.log('✓ Execution complete');
    console.log('stdout:', result?.stdout || '(empty)');
    console.log('stderr:', result?.stderr || '(empty)');

    console.log('Killing sandbox...');
    await sandbox.kill();
    console.log('✓ Done');
  } catch (err) {
    console.error('✗ Error:', err.message);
  }
}

test();
