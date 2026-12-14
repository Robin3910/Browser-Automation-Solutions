const fs = require('fs');
const file = 'extension/src/background/index.ts';
let lines = fs.readFileSync(file, 'utf8').split('\n');
// 行号（1-based）来自 Grep：step 内的 saveState 调用在 57(sendC)、93~448。
// sendC 里的 saveState(state) 是通信失败时写 paused，也需要保护，但它不在 step 里——保留原样。
// 替换 step / executeActiveAction / handlePendingFollow 内的 saveState(state)：行 93..448（1-based）
let count = 0;
for (let i = 92; i < 448; i++) {
  if (lines[i].includes('saveState(state)')) {
    lines[i] = lines[i].replace(/saveState\(state\)/g, 'saveStepState(state)');
    count++;
  }
}
fs.writeFileSync(file, lines.join('\n'));
console.log('replaced', count, 'calls');
