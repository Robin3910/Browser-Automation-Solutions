const fs = require('fs');
for (const file of ['background.js', 'content.js']) {
  const s = fs.readFileSync('dist-extension/' + file, 'utf8');
  console.log('=== ' + file + ' (' + Buffer.byteLength(s) + ' bytes) ===');
  const checks = file === 'background.js' ? [
    ['OPEN_NOTE with title', s.includes('title: state.activeAction.title')],
    ['open failure handling', s.includes('openResult.ok')],
    ['detail follow inline', s.includes('note-detail-follow-btn button.follow-button')],
  ] : [
    ['waitForDetailModal', s.includes('waitForDetailModal')],
    ['data-note-id', s.includes('data-note-id')],
    ['close-circle', s.includes('.close-circle')],
    ['contenteditable', s.includes('contenteditable')],
    ['detail bar detect', s.includes('.interact-container .buttons.engage-bar-style')],
    ['a.cover click', s.includes('a.cover')],
  ];
  for (const [k, v] of checks) console.log('  ' + (v ? 'YES' : 'NO ') + ' ' + k);
}
