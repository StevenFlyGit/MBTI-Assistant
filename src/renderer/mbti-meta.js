const MBTI_AXES = [
  {
    axis: 'E/I',
    leftLetter: 'E',
    leftLabel: '外向',
    rightLetter: 'I',
    rightLabel: '内向',
    leftColor: '#ffb86b',
    rightColor: '#7aa7ff',
  },
  {
    axis: 'S/N',
    leftLetter: 'S',
    leftLabel: '实感',
    rightLetter: 'N',
    rightLabel: '直觉',
    leftColor: '#64c27b',
    rightColor: '#a68cff',
  },
  {
    axis: 'T/F',
    leftLetter: 'T',
    leftLabel: '思考',
    rightLetter: 'F',
    rightLabel: '情感',
    leftColor: '#5eb7c7',
    rightColor: '#ff8aa8',
  },
  {
    axis: 'J/P',
    leftLetter: 'J',
    leftLabel: '判断',
    rightLetter: 'P',
    rightLabel: '感知',
    leftColor: '#d6a64f',
    rightColor: '#8bd3c7',
  },
];

const MBTI_LABELS = MBTI_AXES.reduce((labels, axis) => {
  labels[axis.leftLetter] = axis.leftLabel;
  labels[axis.rightLetter] = axis.rightLabel;
  return labels;
}, {
  M: '待遇见',
  B: '待记录',
});

function normalizeMbtiValue(value) {
  const normalized = String(value || '').trim().toUpperCase();
  return /^[EI][SN][TF][JP]$/.test(normalized) ? normalized : '';
}

function getMbtiDisplayLetters(value) {
  return normalizeMbtiValue(value) || 'MBTI';
}

function getLetterColor(letter) {
  const axis = MBTI_AXES.find(
    (item) => item.leftLetter === letter || item.rightLetter === letter,
  );

  if (!axis) {
    return '#2f8f71';
  }

  return axis.leftLetter === letter ? axis.leftColor : axis.rightColor;
}

function createMbtiAvatar(value, options = {}) {
  const letters = getMbtiDisplayLetters(value).split('');
  const avatar = document.createElement('div');
  avatar.className = `mbti-avatar ${options.compact ? 'is-compact' : ''}`.trim();
  avatar.setAttribute('aria-label', `${letters.join('')} 桌面助手形象`);

  letters.forEach((letter) => {
    const tile = document.createElement('span');
    tile.className = 'mbti-letter-tile';
    tile.dataset.letter = letter;

    const glyph = document.createElement('strong');
    glyph.textContent = letter;

    const label = document.createElement('small');
    label.textContent = MBTI_LABELS[letter] || '类型';

    tile.append(glyph, label);
    avatar.append(tile);
  });

  return avatar;
}

function renderMbtiAvatar(container, value, options) {
  container.replaceChildren(createMbtiAvatar(value, options));
}

window.MBTI_META = {
  axes: MBTI_AXES,
  labels: MBTI_LABELS,
  normalize: normalizeMbtiValue,
  displayLetters: getMbtiDisplayLetters,
  createAvatar: createMbtiAvatar,
  renderAvatar: renderMbtiAvatar,
};
