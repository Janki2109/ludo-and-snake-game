// Central map of the real supplied art assets in /public/images.
// Filenames/extensions must match exactly what's on disk — do not "clean up"
// the names here without renaming the actual files, or production 404s.
const base = "/images";
const p = (name: string) => encodeURI(`${base}/${name}`);

export const IMAGES = {
  appBackground: p("background image app.jpeg"),
  dinoAdventureBg: p("dinousours image.jpeg"),
  dino2: p("dino2.webp"),
  birds2: p("birds 2.jpeg"),
  bireds: p("bireds.jpeg"),
  ludoCard: p("ludo.jpeg"),
  ludoBoardBg: p("ludo bg.jpeg"),
  snakeLaddersCard: p("snake and ladders.png"),
  dicesIcon: p("dices.jpeg"),
  ludoPawns: p("ludo pawns.webp"),
  mainSnake: p("MAIN SNAKE.jpeg"),
  snake1: p("SNAKE 1.jpeg"),
  snake2: p("SNAKE 2.jpeg"),
} as const;
