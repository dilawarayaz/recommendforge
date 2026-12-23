// RecommendForge — collaborative filtering with matrix factorization.
// A synthetic community of 60 movie fans rates 24 movies. Your ratings are
// added as a new user, then SGD learns latent factors for every user/movie.

export const GENRES = ["Action", "Comedy", "Drama", "Sci-Fi", "Romance", "Thriller", "Animation"] as const;

export interface Movie {
  id: number; title: string; year: number; genre: string; quality: number;
  features: number[]; // per GENRES, 0..1
}

const M = (id: number, title: string, year: number, genre: string, quality: number, f: number[]): Movie =>
  ({ id, title, year, genre, quality, features: f });

// features: Action, Comedy, Drama, Sci-Fi, Romance, Thriller, Animation
export const MOVIES: Movie[] = [
  M(0, "Mad Max: Fury Road", 2015, "Action", 0.9, [1, 0, 0.2, 0.3, 0, 0.6, 0]),
  M(1, "John Wick", 2014, "Action", 0.85, [1, 0.1, 0.2, 0, 0, 0.7, 0]),
  M(2, "The Dark Knight", 2008, "Action", 0.95, [0.9, 0, 0.6, 0.1, 0.1, 0.8, 0]),
  M(3, "Superbad", 2007, "Comedy", 0.8, [0, 1, 0.2, 0, 0.3, 0, 0]),
  M(4, "The Grand Budapest Hotel", 2014, "Comedy", 0.9, [0.1, 0.9, 0.5, 0, 0.3, 0.1, 0]),
  M(5, "Deadpool", 2016, "Comedy", 0.85, [0.8, 1, 0.1, 0.3, 0.2, 0.3, 0]),
  M(6, "The Shawshank Redemption", 1994, "Drama", 0.98, [0.1, 0, 1, 0, 0, 0.3, 0]),
  M(7, "Parasite", 2019, "Drama", 0.95, [0, 0.3, 0.9, 0, 0, 0.8, 0]),
  M(8, "Whiplash", 2014, "Drama", 0.92, [0, 0, 1, 0, 0.1, 0.5, 0]),
  M(9, "Interstellar", 2014, "Sci-Fi", 0.93, [0.3, 0, 0.7, 1, 0.2, 0.4, 0]),
  M(10, "Blade Runner 2049", 2017, "Sci-Fi", 0.9, [0.4, 0, 0.6, 1, 0.2, 0.5, 0]),
  M(11, "The Matrix", 1999, "Sci-Fi", 0.94, [0.8, 0, 0.3, 1, 0.2, 0.5, 0]),
  M(12, "Titanic", 1997, "Romance", 0.88, [0.3, 0, 0.7, 0, 1, 0.2, 0]),
  M(13, "La La Land", 2016, "Romance", 0.87, [0, 0.4, 0.6, 0, 1, 0, 0]),
  M(14, "Pride & Prejudice", 2005, "Romance", 0.86, [0, 0.3, 0.7, 0, 1, 0, 0]),
  M(15, "Se7en", 1995, "Thriller", 0.92, [0.2, 0, 0.5, 0, 0, 1, 0]),
  M(16, "Gone Girl", 2014, "Thriller", 0.9, [0, 0, 0.6, 0, 0.3, 1, 0]),
  M(17, "Shutter Island", 2010, "Thriller", 0.89, [0.1, 0, 0.6, 0.1, 0, 1, 0]),
  M(18, "Spider-Verse", 2018, "Animation", 0.95, [0.7, 0.5, 0.4, 0.4, 0.1, 0.2, 1]),
  M(19, "Coco", 2017, "Animation", 0.92, [0.2, 0.5, 0.7, 0, 0, 0, 1]),
  M(20, "Spirited Away", 2001, "Animation", 0.96, [0.2, 0.3, 0.7, 0.2, 0.1, 0.2, 1]),
  M(21, "Inception", 2010, "Sci-Fi", 0.93, [0.7, 0, 0.4, 1, 0.2, 0.7, 0]),
  M(22, "Avengers: Endgame", 2019, "Action", 0.88, [1, 0.4, 0.4, 0.5, 0.1, 0.3, 0]),
  M(23, "Forrest Gump", 1994, "Drama", 0.91, [0.1, 0.3, 1, 0, 0.5, 0, 0]),
];

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Rating { user: number; movie: number; value: number; }
export interface Fan { id: number; name: string; taste: number[]; ratings: Rating[]; }

const FAN_NAMES = ["Ayesha", "Bilal", "Chen", "Diego", "Emma", "Fatima", "George", "Hana", "Ivan", "Jia",
  "Kofi", "Lena", "Mateo", "Nora", "Omar", "Priya", "Quinn", "Rosa", "Sam", "Tara",
  "Umar", "Vera", "Waleed", "Xiu", "Yuki", "Zain", "Amara", "Ben", "Clara", "Dev"];

export function generateCommunity(seed = 42, fans = 60): Fan[] {
  const rand = mulberry32(seed);
  const out: Fan[] = [];
  for (let u = 0; u < fans; u++) {
    // Each fan loves 1-2 genres, dislikes others
    const taste = GENRES.map(() => -0.9 + rand() * 1.1);
    const fav1 = Math.floor(rand() * GENRES.length);
    const fav2 = Math.floor(rand() * GENRES.length);
    taste[fav1] += 1.9; taste[fav2] += 1.1;
    const ratings: Rating[] = [];
    for (const m of MOVIES) {
      if (rand() < 0.32) continue; // not watched
      let score = 2.55 + (m.quality - 0.88) * 3.2;
      for (let g = 0; g < GENRES.length; g++) score += taste[g] * m.features[g] * 0.55;
      score += (rand() - 0.5) * 0.9;
      const value = Math.max(1, Math.min(5, Math.round(score)));
      ratings.push({ user: u + 1, movie: m.id, value });
    }
    out.push({ id: u + 1, name: FAN_NAMES[u % FAN_NAMES.length] + (u >= FAN_NAMES.length ? " " + (Math.floor(u / FAN_NAMES.length) + 1) : ""), taste, ratings });
  }
  return out;
}

export interface Model {
  userFactors: number[][]; movieFactors: number[][];
  userBias: number[]; movieBias: number[]; globalMean: number;
  rmseBefore: number; rmseAfter: number; epochs: number; ratingCount: number;
}

export const K = 5; // latent factors

export function trainModel(userRatings: Record<number, number>, epochs = 350, seed = 7): Model {
  const community = generateCommunity();
  const ratings: Rating[] = [];
  for (const fan of community) ratings.push(...fan.ratings);
  for (const [movie, value] of Object.entries(userRatings)) ratings.push({ user: 0, movie: Number(movie), value });

  const nUsers = community.length + 1;
  const nMovies = MOVIES.length;
  const globalMean = ratings.reduce((a, r) => a + r.value, 0) / ratings.length;
  const rand = mulberry32(seed);
  const init = () => Array.from({ length: K }, () => (rand() - 0.5) * 0.35);
  const userFactors = Array.from({ length: nUsers }, init);
  const movieFactors = Array.from({ length: nMovies }, init);
  const userBias = new Array(nUsers).fill(0);
  const movieBias = new Array(nMovies).fill(0);

  const predictRaw = (u: number, m: number) => {
    let p = globalMean + userBias[u] + movieBias[m];
    for (let k = 0; k < K; k++) p += userFactors[u][k] * movieFactors[m][k];
    return p;
  };
  const rmse = () => Math.sqrt(ratings.reduce((a, r) => a + (r.value - predictRaw(r.user, r.movie)) ** 2, 0) / ratings.length);
  const rmseBefore = rmse();

  const lr = 0.035, reg = 0.02;
  const order = ratings.map((_, i) => i);
  for (let epoch = 0; epoch < epochs; epoch++) {
    // deterministic shuffle
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const idx of order) {
      const r = ratings[idx];
      const err = r.value - predictRaw(r.user, r.movie);
      userBias[r.user] += lr * (err - reg * userBias[r.user]);
      movieBias[r.movie] += lr * (err - reg * movieBias[r.movie]);
      for (let k = 0; k < K; k++) {
        const uf = userFactors[r.user][k], mf = movieFactors[r.movie][k];
        userFactors[r.user][k] += lr * (err * mf - reg * uf);
        movieFactors[r.movie][k] += lr * (err * uf - reg * mf);
      }
    }
  }
  return { userFactors, movieFactors, userBias, movieBias, globalMean, rmseBefore, rmseAfter: rmse(), epochs, ratingCount: ratings.length };
}

export function predict(model: Model, user: number, movie: number): number {
  let p = model.globalMean + model.userBias[user] + model.movieBias[movie];
  for (let k = 0; k < K; k++) p += model.userFactors[user][k] * model.movieFactors[movie][k];
  return Math.max(1, Math.min(5, p));
}

export interface Recommendation { movie: Movie; predicted: number; match: number; }
export function recommend(model: Model, userRatings: Record<number, number>, n = 6): Recommendation[] {
  return MOVIES
    .filter((m) => !(m.id in userRatings))
    .map((m) => {
      const predicted = predict(model, 0, m.id);
      return { movie: m, predicted, match: Math.round(((predicted - 1) / 4) * 100) };
    })
    .sort((a, b) => b.predicted - a.predicted)
    .slice(0, n);
}

// Genre affinity from your own ratings: weighted deviation from your mean
export function tasteProfile(userRatings: Record<number, number>): { genre: string; score: number }[] {
  const entries = Object.entries(userRatings);
  if (!entries.length) return GENRES.map((genre) => ({ genre, score: 0 }));
  const mean = entries.reduce((a, [, v]) => a + v, 0) / entries.length;
  return GENRES.map((genre, g) => {
    let num = 0, den = 0;
    for (const [id, v] of entries) {
      const w = MOVIES[Number(id)].features[g];
      num += w * (v - mean); den += w;
    }
    return { genre, score: den > 0.2 ? num / den : 0 };
  }).sort((a, b) => b.score - a.score);
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
}

export interface Neighbour { fan: Fan; similarity: number; loved: Movie | null; }
export function nearestFans(model: Model, userRatings: Record<number, number>, n = 4): Neighbour[] {
  const community = generateCommunity();
  return community
    .map((fan) => {
      const similarity = cosine(model.userFactors[0], model.userFactors[fan.id]);
      const lovedRating = [...fan.ratings]
        .filter((r) => r.value >= 5 && !(r.movie in userRatings))
        .sort((a, b) => b.value - a.value)[0];
      return { fan, similarity, loved: lovedRating ? MOVIES[lovedRating.movie] : null };
    })
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, n);
}

export const PRESETS: Record<string, Record<number, number>> = {
  "Action fan": { 0: 5, 1: 5, 2: 5, 22: 4, 12: 2, 13: 2, 19: 3, 6: 3 },
  "Sci-fi nerd": { 9: 5, 11: 5, 21: 5, 10: 4, 3: 2, 14: 1, 18: 4, 7: 4 },
  "Romance lover": { 12: 5, 13: 5, 14: 5, 23: 4, 0: 1, 15: 2, 19: 4, 4: 4 },
  "Family night": { 19: 5, 20: 5, 18: 5, 22: 4, 15: 1, 16: 1, 5: 3, 23: 4 },
};
