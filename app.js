const lessons = {
  csharp: {
    title: 'C#m · F#m · A · B',
    desc: 'Tonalidad original aproximada: Do sostenido menor. Repite el ciclo con pulso estable.',
    chords: [
      { name: 'C#m', notes: ['C#','E','G#'], bass: ['C#','G#'] },
      { name: 'F#m', notes: ['F#','A','C#'], bass: ['F#','C#'] },
      { name: 'A', notes: ['A','C#','E'], bass: ['A','E'] },
      { name: 'B', notes: ['B','D#','F#'], bass: ['B','F#'] }
    ],
    measures: [
      { name: 'C#m', left: ['C#3','E3','G#3'], right: ['C#4','E4','C#4'] },
      { name: 'F#m', left: ['F#3','A3','C#4'], right: ['C#4','E4','C#4'] },
      { name: 'A', left: ['A3','C#4','E4'], right: ['C#4','E4','C#4'] },
      { name: 'B', left: ['B3','D#4','F#4'], right: ['D#4','C#4','B3'] }
    ],
    steps: [
      ['Ubica el centro tonal', 'Encuentra C# en el piano y úsalo como punto de descanso.'],
      ['Aprende los acordes', 'Toca C#m, F#m, A y B en bloque, un acorde por compás.'],
      ['Separa las manos', 'Mano izquierda toca la tríada (raíz + tercera + quinta). Mano derecha toca la melodía corta.'],
      ['Agrega groove', 'Usa acentos en 1 y 3. Mantén los acordes cortos y livianos.'],
      ['Sube el tempo', 'Empieza lento y sube de 5 BPM cuando no haya cortes entre compases.']
    ]
  },
  dminor: {
    title: 'Dm · Gm · Bb · C',
    desc: 'Versión fácil en Re menor. Sigue la tabla de izquierda y derecha para practicar el patrón de la clase.',
    chords: [
      { name: 'Dm', notes: ['D','F','A'], bass: ['D','A'] },
      { name: 'Gm', notes: ['G','Bb','D'], bass: ['G','D'] },
      { name: 'Bb', notes: ['Bb','D','F'], bass: ['Bb','F'] },
      { name: 'C', notes: ['C','E','G'], bass: ['C','G'] }
    ],
    measures: [
      { name: 'Dm', left: ['D3','F3','A3'], right: ['D4','F4','D4'] },
      { name: 'Gm', left: ['D3','G3','Bb3'], right: ['D4','F4','D4'] },
      { name: 'Bb', left: ['D3','F3','Bb3'], right: ['D4','F4','D4'] },
      { name: 'C', left: ['C3','E3','G3'], right: ['E4','D4','C4'] }
    ],
    steps: [
      ['Ubica Re menor', 'Encuentra D y toca D-F-A. Ese será el acorde casa.'],
      ['Memoriza el ciclo', 'Dm, Gm, Bb y C. Repite sin mirar la pantalla.'],
      ['Mano izquierda simple', 'Toca primero el acorde completo y luego prueba solo la raíz.'],
      ['Suma melodía', 'La mano derecha toca tres notas por compás, siempre con pulso estable.'],
      ['Hazlo musical', 'Toca suave, con precisión, y deja respirar cada compás.']
    ]
  }
};

const whiteNotes = ['C','D','E','F','G','A','B'];
const blackAfter = { C:'C#', D:'D#', F:'F#', G:'G#', A:'Bb' };
const noteOffsets = { C:0, 'C#':1, Db:1, D:2, 'D#':3, Eb:3, E:4, F:5, 'F#':6, Gb:6, G:7, 'G#':8, Ab:8, A:9, 'A#':10, Bb:10, B:11 };
const piano = document.getElementById('pianoKeys');
const chordButtons = document.getElementById('chordButtons');
const stepsBox = document.getElementById('steps');
const checklist = document.getElementById('checklist');
const measureStrip = document.getElementById('measureStrip');
const playStatus = document.getElementById('playStatus');
const loopMeasure = document.getElementById('loopMeasure');
const scoreSvg = document.getElementById('scoreSvg');
let currentKey = 'csharp';
let activeChordIndex = 0;
let activeMeasureIndex = 0;
let metroTimer = null;
let beat = 0;
let audioCtx = null;
let playbackTimers = [];
let activeOscillators = [];
let isPlaying = false;

function buildPiano(){
  piano.innerHTML = '';
  const octaves = [3,4,5];
  let whiteIndex = 0;
  octaves.forEach(oct => {
    whiteNotes.forEach(note => {
      const key = document.createElement('div');
      key.className = 'key white-key';
      key.dataset.note = note;
      key.dataset.pitch = note + oct;
      key.textContent = note + oct;
      piano.appendChild(key);
      if(blackAfter[note]){
        const black = document.createElement('div');
        black.className = 'key black-key';
        black.dataset.note = blackAfter[note];
        black.dataset.pitch = blackAfter[note] + oct;
        black.textContent = blackAfter[note];
        black.style.left = `${whiteIndex * 64 + 44}px`;
        piano.appendChild(black);
      }
      whiteIndex++;
    });
  });
}

function normalize(note){
  return note.replace('Db','C#').replace('Eb','D#').replace('Gb','F#').replace('Ab','G#').replace('A#','Bb').replace(/[0-9]/g, '');
}

function getPitchName(pitch){
  return pitch.replace(/[0-9]/g, '');
}

function noteToFrequency(pitch){
  const match = pitch.match(/^([A-G](?:#|b)?)(\d)$/);
  if(!match) return 440;
  const [, note, octaveText] = match;
  const midi = (Number(octaveText) + 1) * 12 + noteOffsets[note];
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function ensureAudio(){
  if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if(audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function renderLesson(){
  const data = lessons[currentKey];
  document.getElementById('progression-title').textContent = data.title;
  document.getElementById('progression-desc').textContent = data.desc;
  chordButtons.innerHTML = '';
  data.chords.forEach((chord, index) => {
    const btn = document.createElement('button');
    btn.className = 'chord-btn' + (index === activeChordIndex ? ' active' : '');
    btn.textContent = chord.name;
    btn.addEventListener('click', () => {
      activeChordIndex = index;
      activeMeasureIndex = index;
      renderLesson();
    });
    chordButtons.appendChild(btn);
  });
  stepsBox.innerHTML = data.steps.map((step, index) => `<div class="step"><div class="step-num">${index + 1}</div><div><h4>${step[0]}</h4><p>${step[1]}</p></div></div>`).join('');
  checklist.innerHTML = ['Escuché mano izquierda sola','Escuché mano derecha sola','Toqué compás por compás','Uní ambas manos lento','Hice una vuelta completa'].map((text, index) => `<label class="check"><input type="checkbox"> ${index + 1}. ${text}</label>`).join('');
  renderTrainer();
  renderScore();
  highlightChord();
}

function renderTrainer(){
  const data = lessons[currentKey];
  const measure = data.measures[activeMeasureIndex];
  document.getElementById('measureTitle').textContent = `Compás ${activeMeasureIndex + 1}: ${measure.name}`;
  document.getElementById('leftNotesLabel').textContent = measure.left.join(' · ');
  document.getElementById('rightNotesLabel').textContent = measure.right.join(' · ');
  measureStrip.innerHTML = data.measures.map((item, index) => {
    const active = index === activeMeasureIndex ? ' active' : '';
    return `<button class="measure-pill${active}" data-measure="${index}"><b>${index + 1}. ${item.name}</b><span>Izq: ${item.left.map(getPitchName).join('-')} · Der: ${item.right.map(getPitchName).join('-')}</span></button>`;
  }).join('');
  measureStrip.querySelectorAll('[data-measure]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopPlayback();
      activeMeasureIndex = Number(btn.dataset.measure);
      activeChordIndex = activeMeasureIndex;
      renderLesson();
    });
  });
}

const RIGHT_COLOR = '#0284c7';
const LEFT_COLOR = '#7c3aed';

function pitchToVexKey(pitch){
  const match = pitch.match(/^([A-G])(#|b)?(\d)$/);
  if(!match) return { key: 'c/4', acc: null };
  const [, letter, acc, octave] = match;
  return { key: `${letter.toLowerCase()}${acc || ''}/${octave}`, acc: acc || null };
}

function renderScore(){
  if(typeof Vex === 'undefined' || !Vex.Flow){ return; }
  const VF = Vex.Flow;
  const data = lessons[currentKey];
  const container = document.getElementById('scoreContainer');
  container.innerHTML = '';

  const measures = data.measures;
  const firstExtra = 84;           // espacio para clave + compás en el primer compás
  const measureWidth = 230;
  const startX = 14;
  const trebleY = 50;
  const bassY = 165;
  const totalWidth = startX + firstExtra + measureWidth * measures.length + 24;
  const totalHeight = 300;

  const renderer = new VF.Renderer(container, VF.Renderer.Backends.SVG);
  renderer.resize(totalWidth, totalHeight);
  const ctx = renderer.getContext();

  let x = startX;
  measures.forEach((measure, i) => {
    const first = i === 0;
    const last = i === measures.length - 1;
    const width = measureWidth + (first ? firstExtra : 0);

    const treble = new VF.Stave(x, trebleY, width);
    const bass = new VF.Stave(x, bassY, width);

    if(first){
      treble.addClef('treble').addTimeSignature('4/4');
      bass.addClef('bass').addTimeSignature('4/4');
    }
    if(last){
      treble.setEndBarType(VF.Barline.type.END);
      bass.setEndBarType(VF.Barline.type.END);
    }

    treble.setContext(ctx).draw();
    bass.setContext(ctx).draw();

    if(first){
      new VF.StaveConnector(treble, bass).setType('brace').setContext(ctx).draw();
      new VF.StaveConnector(treble, bass).setType('singleLeft').setContext(ctx).draw();
    }
    if(last){
      new VF.StaveConnector(treble, bass).setType('boldDoubleRight').setContext(ctx).draw();
    }

    // Resaltado del compás activo
    if(i === activeMeasureIndex){
      ctx.save();
      ctx.setFillStyle('rgba(124,58,237,.07)');
      ctx.fillRect(treble.getNoteStartX() - 4, trebleY - 6, width - (treble.getNoteStartX() - x) - 8, (bassY + 70) - (trebleY - 6));
      ctx.restore();
    }

    // Mano derecha (melodía): negra, negra, blanca para llenar 4/4
    const rNotes = measure.right;
    const trebleNotes = rNotes.map((pitch, idx) => {
      const { key, acc } = pitchToVexKey(pitch);
      const duration = idx === rNotes.length - 1 ? 'h' : 'q';
      const note = new VF.StaveNote({ clef: 'treble', keys: [key], duration });
      if(acc) note.addModifier(new VF.Accidental(acc), 0);
      note.setStyle({ fillStyle: RIGHT_COLOR, strokeStyle: RIGHT_COLOR });
      return note;
    });

    // Mano izquierda (armonía): acorde sostenido como redonda
    const bassKeys = measure.left.map(p => pitchToVexKey(p).key);
    const bassNote = new VF.StaveNote({ clef: 'bass', keys: bassKeys, duration: 'w' });
    measure.left.forEach((p, idx) => {
      const acc = pitchToVexKey(p).acc;
      if(acc) bassNote.addModifier(new VF.Accidental(acc), idx);
    });
    bassNote.setStyle({ fillStyle: LEFT_COLOR, strokeStyle: LEFT_COLOR });

    const trebleVoice = new VF.Voice({ num_beats: 4, beat_value: 4 }).addTickables(trebleNotes);
    const bassVoice = new VF.Voice({ num_beats: 4, beat_value: 4 }).addTickables([bassNote]);

    const formatWidth = width - (first ? firstExtra + 26 : 36);
    new VF.Formatter().joinVoices([trebleVoice]).joinVoices([bassVoice]).format([trebleVoice, bassVoice], formatWidth);
    trebleVoice.draw(ctx, treble);
    bassVoice.draw(ctx, bass);

    // Cifrado de acorde encima del pentagrama
    ctx.save();
    ctx.setFont('Inter, sans-serif', 15, 'bold');
    ctx.setFillStyle(i === activeMeasureIndex ? LEFT_COLOR : '#1f2937');
    ctx.fillText(measure.name, treble.getNoteStartX(), trebleY - 12);
    ctx.restore();

    x += width;
  });
}

function highlightChord(){
  clearHandHighlights();
  const chord = lessons[currentKey].chords[activeChordIndex];
  const active = [...chord.notes, ...chord.bass].map(normalize);
  document.querySelectorAll('.key').forEach(key => {
    key.classList.toggle('active', active.includes(normalize(key.dataset.note)));
  });
  document.getElementById('activeChord').textContent = chord.name;
  document.getElementById('activeNotes').textContent = chord.notes.join(' · ');
}

function clearHandHighlights(){
  document.querySelectorAll('.key').forEach(key => key.classList.remove('left-active', 'right-active'));
}

function highlightHand(notes, hand){
  const className = hand === 'left' ? 'left-active' : 'right-active';
  notes.forEach(note => {
    document.querySelectorAll('.key').forEach(key => {
      if(key.dataset.pitch === note) key.classList.add(className);
    });
  });
}

function playTone(pitch, startTime, duration, hand){
  const ctx = ensureAudio();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = hand === 'left' ? 'triangle' : 'sine';
  oscillator.frequency.setValueAtTime(noteToFrequency(pitch), startTime);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(hand === 'left' ? 0.18 : 0.14, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.04);
  activeOscillators.push(oscillator);
}

function scheduleVisual(callback, delayMs){
  const timer = window.setTimeout(callback, delayMs);
  playbackTimers.push(timer);
}

function playMeasure(index, mode, offsetBeats = 0){
  const ctx = ensureAudio();
  const beatMs = 60000 / Number(tempo.value);
  const measure = lessons[currentKey].measures[index];
  const startTime = ctx.currentTime + (offsetBeats * beatMs) / 1000 + 0.04;
  const visualOffset = offsetBeats * beatMs;

  scheduleVisual(() => {
    activeMeasureIndex = index;
    activeChordIndex = index;
    renderTrainer();
    renderScore();
    playStatus.textContent = `Sonando compás ${index + 1}: ${measure.name}`;
  }, visualOffset);

  if(mode === 'left' || mode === 'both'){
    measure.left.forEach(note => playTone(note, startTime, (beatMs * 3.7) / 1000, 'left'));
    scheduleVisual(() => highlightHand(measure.left, 'left'), visualOffset);
  }

  if(mode === 'right' || mode === 'both'){
    measure.right.forEach((note, noteIndex) => {
      const noteStart = startTime + (noteIndex * beatMs) / 1000;
      playTone(note, noteStart, (beatMs * 0.82) / 1000, 'right');
      scheduleVisual(() => {
        document.querySelectorAll('.key').forEach(key => key.classList.remove('right-active'));
        highlightHand([note], 'right');
      }, visualOffset + noteIndex * beatMs);
    });
  }

  scheduleVisual(() => {
    clearHandHighlights();
    highlightChord();
  }, visualOffset + beatMs * 3.8);
}

function playSelection(mode){
  stopPlayback(false);
  ensureAudio();
  isPlaying = true;
  const data = lessons[currentKey];
  const beatMs = 60000 / Number(tempo.value);
  const fullRunModes = ['all', 'all-right', 'all-left'];
  const sequence = fullRunModes.includes(mode) ? data.measures.map((_, index) => index) : [activeMeasureIndex];
  const handMode = mode === 'all-right' ? 'right' : mode === 'all-left' ? 'left' : mode === 'all' ? 'both' : mode;
  const statusByMode = {
    all: 'Sonando ambas manos seguidas',
    'all-right': 'Sonando derecha seguida',
    'all-left': 'Sonando izquierda seguida'
  };
  playStatus.textContent = statusByMode[mode] || 'Preparando sonido...';
  sequence.forEach((measureIndex, order) => playMeasure(measureIndex, handMode, order * 4));
  const totalMs = sequence.length * 4 * beatMs;
  scheduleVisual(() => {
    isPlaying = false;
    if(loopMeasure.checked && !fullRunModes.includes(mode)){
      playSelection(mode);
      return;
    }
    playStatus.textContent = 'Listo para practicar';
    highlightChord();
  }, totalMs + 120);
}

function stopPlayback(resetStatus = true){
  playbackTimers.forEach(timer => clearTimeout(timer));
  playbackTimers = [];
  activeOscillators.forEach(oscillator => {
    try { oscillator.stop(); } catch(error) {}
  });
  activeOscillators = [];
  isPlaying = false;
  clearHandHighlights();
  if(resetStatus) playStatus.textContent = 'Listo para practicar';
}

document.querySelectorAll('.mode').forEach(btn => {
  btn.addEventListener('click', () => {
    stopPlayback();
    document.querySelectorAll('.mode').forEach(item => item.classList.remove('active'));
    btn.classList.add('active');
    currentKey = btn.dataset.key;
    activeChordIndex = 0;
    activeMeasureIndex = 0;
    renderLesson();
  });
});

document.querySelectorAll('[data-scroll]').forEach(btn => {
  btn.addEventListener('click', () => document.querySelector(btn.dataset.scroll).scrollIntoView({behavior:'smooth'}));
});

document.querySelectorAll('[data-play]').forEach(btn => {
  btn.addEventListener('click', () => playSelection(btn.dataset.play));
});

document.getElementById('prevMeasure').addEventListener('click', () => {
  stopPlayback();
  const total = lessons[currentKey].measures.length;
  activeMeasureIndex = (activeMeasureIndex - 1 + total) % total;
  activeChordIndex = activeMeasureIndex;
  renderLesson();
});

document.getElementById('nextMeasure').addEventListener('click', () => {
  stopPlayback();
  const total = lessons[currentKey].measures.length;
  activeMeasureIndex = (activeMeasureIndex + 1) % total;
  activeChordIndex = activeMeasureIndex;
  renderLesson();
});

document.getElementById('stopPlayback').addEventListener('click', () => {
  stopPlayback();
  highlightChord();
});

const tempo = document.getElementById('tempo');
tempo.addEventListener('input', () => document.getElementById('tempoValue').textContent = tempo.value);

document.getElementById('metronomeBtn').addEventListener('click', event => {
  if(metroTimer){
    clearInterval(metroTimer);
    metroTimer = null;
    event.target.textContent = 'Iniciar pulso';
    document.querySelectorAll('.beats span').forEach(item => item.classList.remove('active'));
    return;
  }
  event.target.textContent = 'Detener pulso';
  const tick = () => {
    const dots = document.querySelectorAll('.beats span');
    dots.forEach(item => item.classList.remove('active'));
    dots[beat % 4].classList.add('active');
    beat++;
  };
  tick();
  metroTimer = setInterval(tick, 60000 / Number(tempo.value));
});

tempo.addEventListener('change', () => {
  if(isPlaying) stopPlayback();
  if(metroTimer){
    clearInterval(metroTimer);
    metroTimer = null;
    document.getElementById('metronomeBtn').click();
  }
});

buildPiano();
renderLesson();
