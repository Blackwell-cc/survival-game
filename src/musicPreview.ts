/** Developer-only entry point; deliberately not imported by the game. */
import { duckMusic, getMusicVolume, playMusic, setMusicVolume, stopMusic, syncMusicMute, type TrackId } from './render/music';
import { isMuted, play, setMuted, unlock } from './render/sfx';

const status = document.querySelector<HTMLElement>('#status')!;
const volume = document.querySelector<HTMLInputElement>('#volume')!;
const volumeValue = document.querySelector<HTMLOutputElement>('#volume-value')!;
const mute = document.querySelector<HTMLInputElement>('#mute')!;
const tracks = document.querySelectorAll<HTMLButtonElement>('[data-track]');

for (const button of tracks) {
  button.addEventListener('click', () => {
    const track = button.dataset.track as TrackId;
    playMusic(track);
    for (const other of tracks) other.setAttribute('aria-pressed', String(other === button));
    status.textContent = `Selected: ${track} (audio waits for a gesture if blocked)`;
  });
}
document.querySelector('#stop')!.addEventListener('click', () => {
  stopMusic();
  for (const button of tracks) button.setAttribute('aria-pressed', 'false');
  status.textContent = 'Stopped (800 ms fade)';
});
function showVolume(): void {
  volume.value = String(getMusicVolume());
  volumeValue.value = `${Math.round(getMusicVolume() * 100)}%`;
}
volume.addEventListener('input', () => { setMusicVolume(Number(volume.value)); showVolume(); });
document.querySelector<HTMLInputElement>('#duck')!.addEventListener('change', (event) => {
  duckMusic((event.currentTarget as HTMLInputElement).checked);
});
mute.checked = isMuted();
mute.addEventListener('change', () => { setMuted(mute.checked); syncMusicMute(); });
document.querySelector('#sfx')!.addEventListener('click', () => {
  unlock();
  play('hit');
  play('gem');
});
window.addEventListener('pagehide', () => stopMusic(0));
showVolume();
