// Player de áudio natalino usando a trilha MP3 oficial do Lava Jato do Faro.
// Usa o elemento <audio id="bg-christmas-audio"> pré-carregado no index.html (com fallback dinâmico)
// e caminho relativo ('./musica-natal.mp3') para funcionar no GitHub Pages (/lavajato/) e Vercel (/).

const CHRISTMAS_TRACK_URL = './musica-natal.mp3';

class ChristmasMusicPlayer {
  private audio: HTMLAudioElement | null = null;
  private playing = false;
  private pendingStart: Promise<boolean> | null = null;
  private listeners = new Set<(playing: boolean) => void>();

  private notifyListeners(): void {
    const state = this.isPlaying();
    this.listeners.forEach((listener) => listener(state));
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }

    if (!this.audio) {
      const existing = document.getElementById('bg-christmas-audio') as HTMLAudioElement | null;
      const audio = existing ?? new Audio(CHRISTMAS_TRACK_URL);

      if (!existing) {
        audio.src = CHRISTMAS_TRACK_URL;
      }

      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.35;
      audio.setAttribute('playsinline', '');
      audio.setAttribute('webkit-playsinline', '');

      if (audio.dataset.faroBound !== '1') {
        audio.dataset.faroBound = '1';

        audio.addEventListener('play', () => {
          this.playing = true;
          this.notifyListeners();
        });

        audio.addEventListener('playing', () => {
          this.playing = true;
          this.notifyListeners();
        });

        audio.addEventListener('pause', () => {
          this.playing = false;
          this.notifyListeners();
        });

        audio.addEventListener('ended', () => {
          if (!audio.loop) {
            this.playing = false;
            this.notifyListeners();
          }
        });

        audio.addEventListener('error', () => {
          this.playing = false;
          this.notifyListeners();
        });
      }

      this.playing = !audio.paused && !audio.ended;
      this.audio = audio;
    }

    return this.audio;
  }

  public onStateChange(listener: (playing: boolean) => void): () => void {
    this.ensureAudio();
    this.listeners.add(listener);
    listener(this.isPlaying());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public start(): Promise<boolean> {
    const audio = this.ensureAudio();
    if (!audio) return Promise.resolve(false);

    if (!audio.paused && !audio.ended) {
      this.playing = true;
      this.notifyListeners();
      return Promise.resolve(true);
    }

    if (this.pendingStart) {
      return this.pendingStart;
    }

    try {
      // Chamado de forma síncrona dentro do gesto do usuário para compatibilidade com iOS/Android
      const playPromise = audio.play();
      const attempt = Promise.resolve(playPromise)
        .then(() => {
          this.playing = true;
          this.pendingStart = null;
          this.notifyListeners();
          return true;
        })
        .catch(() => {
          this.playing = false;
          this.pendingStart = null;
          this.notifyListeners();
          return false;
        });
      this.pendingStart = attempt;
      return attempt;
    } catch {
      this.playing = false;
      this.pendingStart = null;
      this.notifyListeners();
      return Promise.resolve(false);
    }
  }

  public stop(): void {
    if (this.audio) {
      try {
        this.audio.pause();
      } catch {
        // Ignora erro caso o elemento não esteja pronto
      }
    }
    this.playing = false;
    this.pendingStart = null;
    this.notifyListeners();
  }

  public isPlaying(): boolean {
    if (this.audio) {
      return !this.audio.paused && !this.audio.ended;
    }
    return this.playing;
  }
}

export const christmasMusicPlayer = new ChristmasMusicPlayer();
