const MBTI_SWITCH_PAIRS = window.MBTI_META?.axes || [
  { leftLetter: 'E', leftLabel: '外向', rightLetter: 'I', rightLabel: '内向' },
  { leftLetter: 'S', leftLabel: '实感', rightLetter: 'N', rightLabel: '直觉' },
  { leftLetter: 'T', leftLabel: '思考', rightLetter: 'F', rightLabel: '情感' },
  { leftLetter: 'J', leftLabel: '判断', rightLetter: 'P', rightLabel: '感知' },
];

function createMbtiSwitchButton(pair) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'mbti-switch';
  button.setAttribute('role', 'switch');
  button.setAttribute('aria-checked', 'false');
  button.dataset.leftLetter = pair.leftLetter;
  button.dataset.rightLetter = pair.rightLetter;

  const leftLabel = document.createElement('span');
  leftLabel.className = 'switch-label';
  leftLabel.textContent = `${pair.leftLetter} ${pair.leftLabel}`;

  const track = document.createElement('span');
  track.className = 'switch-track';
  track.setAttribute('aria-hidden', 'true');

  const dot = document.createElement('span');
  dot.className = 'switch-dot';
  track.append(dot);

  const rightLabel = document.createElement('span');
  rightLabel.className = 'switch-label';
  rightLabel.textContent = `${pair.rightLetter} ${pair.rightLabel}`;

  button.append(leftLabel, track, rightLabel);
  return button;
}

window.createMbtiSwitchControl = function createMbtiSwitchControl(container, hiddenInput, options = {}) {
  const onChange = typeof options.onChange === 'function' ? options.onChange : null;
  const switches = MBTI_SWITCH_PAIRS.map(createMbtiSwitchButton);
  const clearButton = document.createElement('button');
  clearButton.type = 'button';
  clearButton.className = 'ghost mbti-clear';
  clearButton.textContent = '清空 · reset';
  container.replaceChildren(...switches, clearButton);

  const selectedLetters = new Array(switches.length).fill('');

  function getValue() {
    return selectedLetters.every(Boolean) ? selectedLetters.join('') : '';
  }

  function syncHiddenInput(fireChange = false) {
    hiddenInput.value = getValue();
    if (fireChange && onChange) {
      onChange(getValue());
    }
  }

  function selectValue(value, fireChange = false) {
    const normalized = window.MBTI_META?.normalize
      ? window.MBTI_META.normalize(value)
      : String(value || '').toUpperCase();
    const letters = normalized.split('');

    switches.forEach((switchButton, index) => {
      const nextLetter = letters[index] || '';
      const isRightSelected = letters[index] === switchButton.dataset.rightLetter;
      const isSelected = Boolean(nextLetter);
      selectedLetters[index] = nextLetter;
      switchButton.setAttribute('aria-checked', String(isSelected && isRightSelected));
      switchButton.classList.toggle('is-right', isRightSelected);
      switchButton.classList.toggle('is-unset', !isSelected);
    });

    syncHiddenInput(fireChange);
  }

  switches.forEach((switchButton) => {
    switchButton.addEventListener('click', () => {
      const switchIndex = switches.indexOf(switchButton);
      const currentLetter = selectedLetters[switchIndex];
      const nextLetter =
        currentLetter === switchButton.dataset.leftLetter
          ? switchButton.dataset.rightLetter
          : switchButton.dataset.leftLetter;
      selectedLetters[switchIndex] = nextLetter;
      const isRightSelected = nextLetter === switchButton.dataset.rightLetter;
      switchButton.setAttribute('aria-checked', String(isRightSelected));
      switchButton.classList.toggle('is-right', isRightSelected);
      switchButton.classList.remove('is-unset');
      syncHiddenInput(true);
    });
  });

  clearButton.addEventListener('click', () => selectValue('', true));

  selectValue('');

  return {
    getValue,
    selectValue,
    clear: () => selectValue('', true),
  };
};
