export interface PlaySettings {
  device: 'tablet' | 'phone';
  hidePictures: boolean;
}

const KEY = 'kwp.play-settings.v1';

export function loadPlaySettings(): PlaySettings {
  const defaults: PlaySettings = {
    device: window.matchMedia('(max-width: 700px)').matches ? 'phone' : 'tablet',
    hidePictures: false,
  };

  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return {
      device: saved?.device === 'phone' || saved?.device === 'tablet' ? saved.device : defaults.device,
      hidePictures: saved?.hidePictures === true,
    };
  } catch {
    return defaults;
  }
}

export function savePlaySettings(settings: PlaySettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // The current session can still use the selected settings.
  }
}
