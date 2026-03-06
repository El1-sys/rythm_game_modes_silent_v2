let song, analyzer, img;
let notes = [];
let particles = [];
let laneFlashes = [0, 0, 0, 0];
let score = 0, combo = 0, isStarted = false, pulse = 0;
let highScore = 0;
let speedSlider; 

function setup() {
  createCanvas(windowWidth, windowHeight);
  analyzer = new p5.Amplitude();
  
  highScore = localStorage.getItem("rythmHighScore") || 0;

  // Boutons d'importation
  let btnMusic = createFileInput(handleMusic);
  btnMusic.position(20, 40);
  let btnImg = createFileInput(handleImage);
  btnImg.position(20, 80);

  // RÉGLAGE DE DIFFICULTÉ
  speedSlider = createSlider(300, 1200, 600, 50);
  speedSlider.position(20, 130);
  speedSlider.style('width', '150px');
}

function handleMusic(file) {
  if (file.type === 'audio') {
    song = loadSound(file.data, () => {
      song.play();
      isStarted = true;
      score = 0; combo = 0; notes = [];
    });
  }
}

function handleImage(file) {
  if (file.type === 'image') img = loadImage(file.data);
}

function draw() {
  background(12);
  let level = analyzer.getLevel();
  pulse = lerp(pulse, level * 150, 0.15);
  let speed = speedSlider.value();

  // Affichage du fond
  if (img) {
    push();
    imageMode(CENTER);
    translate(width/2, height/2);
    scale(1 + level * 0.1);
    tint(255, 120);
    image(img, 0, 0, width, height);
    pop();
  }

  // Rails et Flashs
  for (let i = 0; i < 4; i++) {
    stroke(255, 15);
    line(i * width/4, 0, i * width/4, height);
    noStroke();
    fill(0, 255, 200, laneFlashes[i]);
    rect(i * width/4, 0, width/4, height);
    laneFlashes[i] = lerp(laneFlashes[i], 0, 0.2);
  }

  // Ligne de frappe
  stroke(255, 0, 255, 150 + pulse);
  strokeWeight(4);
  line(0, height-100, width, height-100);

  // Texte d'aide pour le curseur
  fill(0, 255, 200);
  noStroke();
  textSize(12);
  textAlign(LEFT);
  text("DIFFICULTÉ : " + speed, 20, 125);

  if (isStarted && song.isPlaying()) {
    let time = song.currentTime();
    
    // Génération des notes
    if (level > 0.18) {
      if (notes.length === 0 || (time + 1.2) - notes[notes.length-1].t > 0.15) {
        notes.push({ t: time + 1.2, l: floor(random(4)), hit: false });
      }
    }

    for (let i = notes.length - 1; i >= 0; i--) {
      let n = notes[i];
      let timeLeft = n.t - time;
      let y = (height - 100) - (timeLeft * speed); 
      
      if (y > -50 && y < height && !n.hit) {
        fill(0, 255, 200);
        rect(n.l * width/4 + 20, y, width/4 - 40, 25, 8);
      }
      if (timeLeft < -0.15) {
        if(!n.hit) combo = 0;
        notes.splice(i, 1);
      }
    }
    updateParticles();
    drawUI();
  } else {
    // --- LE MENU D'EXPLICATION ICI ---
    drawMenu();
  }
}

function drawMenu() {
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(26);
  textStyle(BOLD);
  text("PRÊT À JOUER ?", width/2, height/2 - 80);
  
  textStyle(NORMAL);
  textSize(18);
  fill(0, 255, 200);
  text("1. CHARGE TON MP3 (BOUTON EN HAUT)", width/2, height/2 - 20);
  text("2. CHOISIS UNE IMAGE DE FOND", width/2, height/2 + 20);
  text("3. JOUE AVEC LES TOUCHES : D  F  J  K", width/2, height/2 + 60);
  
  textSize(14);
  fill(150);
  text("(PENSE À CLIQUER SUR L'ÉCRAN APRÈS LE CHARGEMENT)", width/2, height/2 + 110);
}

function drawUI() {
  fill(255);
  textAlign(CENTER);
  textSize(20);
  text("SCORE: " + score, width/2, 40);
  textSize(14);
  text("RECORD: " + highScore, width/2, 65);
  if (combo > 2) {
    fill(255, 0, 255);
    textSize(45);
    text(combo + " COMBO", width/2, height/2);
  }
}

function keyPressed() {
  let lane = -1;
  let k = key.toLowerCase();
  if (k === 'd') lane = 0;
  if (k === 'f') lane = 1;
  if (k === 'j') lane = 2;
  if (k === 'k') lane = 3;

  if (lane !== -1 && isStarted) {
    laneFlashes[lane] = 150;
    let time = song.currentTime();
    for (let n of notes) {
      if (n.l === lane && abs(n.t - time) < 0.15 && !n.hit) {
        n.hit = true;
        score += 100 + (combo * 10);
        combo++;
        if(score > highScore) {
          highScore = score;
          localStorage.setItem("rythmHighScore", highScore);
        }
        createExplosion(lane * width/4 + width/8, height-100);
        break;
      }
    }
  }
}

function createExplosion(x, y) {
  for (let i = 0; i < 12; i++) {
    particles.push({x: x, y: y, vx: random(-5, 5), vy: random(-10, -2), life: 255});
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx; p.y += p.vy; p.life -= 12;
    fill(0, 255, 200, p.life);
    noStroke();
    ellipse(p.x, p.y, 6);
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}