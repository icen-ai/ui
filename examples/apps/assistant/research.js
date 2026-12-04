export const starterFiles = [
  {
    id: 'brief',
    name: 'Field Notes · brief.md',
    body: '秋季开放工作室定于 11 月 14 日举办，目标是让参观者在 30 分钟内体验从打样到装订的过程。接待上限 24 人。\nThe open studio is scheduled for November 14. Visitors should explore proofing and binding in 30 minutes. Capacity is 24 guests.',
  },
  {
    id: 'production',
    name: 'Production log.txt',
    body: '目前有两台装订机，一台需要更换压杆。负责人 Mira 在周四前复检备用机。若延期，工作坊每组限制 6 人。\nTwo binding presses are available. One needs a new lever. Mira will inspect the spare by Thursday. Limit each workshop group to six if delayed.',
  },
  {
    id: 'agenda',
    name: 'Run of show.md',
    body: '10:00 入场，10:15 纸样讲解，10:30 装订实操，11:00 自由参观。Oliver 负责引导，Inês 负责物料。\nDoors open at 10:00, proofing at 10:15, binding at 10:30, open viewing at 11:00. Oliver hosts and Inês manages supplies.',
  },
];
function tokens(text) {
  const words = text.toLowerCase().match(/[a-z0-9]{2,}|[\u3400-\u9fff]+/g) || [];
  return words.flatMap((w) =>
    /^[\u3400-\u9fff]/.test(w) && w.length > 1
      ? Array.from({ length: w.length - 1 }, (_, i) => w.slice(i, i + 2))
      : w,
  );
}
export function localResearch(question, files, mode, en) {
  const query = new Set(tokens(question));
  const ranked = files
    .flatMap((f) =>
      f.body
        .split(/\n+|(?<=[。！？])|(?<=[.!?])\s+/u)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((line) => {
          const terms = tokens(f.name + ' ' + line);
          const matches = terms.filter((w) => query.has(w)).length;
          const sameLanguage = en ? /[a-z]{3}/i.test(line) : /[\u3400-\u9fff]/.test(line);
          const intent =
            mode === 'risks'
              ? /若|需要|延期|风险|delay|need|limit/i.test(line)
              : mode === 'actions'
                ? /负责|复检|安排|hosts|inspect|manages|must/i.test(line)
                : false;
          return {
            line,
            file: f,
            score: matches * 4 + Number(intent) * 7 + Number(sameLanguage) * 2,
            matches,
            intent,
          };
        }),
    )
    .sort((a, b) => b.score - a.score);
  let candidates =
    mode === 'ask'
      ? ranked.filter((r) => r.matches)
      : mode === 'summary'
        ? ranked
        : ranked.filter((r) => r.intent || r.matches);
  const chosen = [];
  for (const r of candidates) {
    if (!chosen.some((c) => c.file.id === r.file.id)) chosen.push(r);
    if (chosen.length === 3) break;
  }
  if (!chosen.length)
    return {
      text: en
        ? 'The selected sources do not contain a matching passage. Try a name, time or phrase from a source, or add a document.'
        : '所选资料中没有找到匹配段落。可以用资料中的人名、时间或关键词查询，或添加一份文档。',
      sources: [],
    };
  const heading = {
    summary: en ? 'Briefing' : '项目简报',
    risks: en ? 'Risks to review' : '待复核的风险',
    actions: en ? 'Action list' : '行动清单',
    ask: en ? 'Relevant findings' : '资料检索结果',
  }[mode];
  return {
    text: heading + '\n\n' + chosen.map((r, i) => '• ' + r.line + ' [' + (i + 1) + ']').join('\n\n'),
    sources: chosen.map((r) => ({ name: r.file.name, body: r.file.body, line: r.line })),
  };
}
