import { ansi } from "../lib/ansi.js"
import { card } from "../lib/card.js"

export default (space) => {
  const songs = space["music-player"]
  const player = card("Music player", { right: "1.5rem", top: "1.5rem", width: "14rem" })
  player.innerHTML = `<pre class="art"></pre><p class="track"></p><p class="muted"></p>
    <button data-previous aria-label="Previous">⏮</button><button data-play aria-label="Play">▶</button><button data-next aria-label="Next">⏭</button>
    <audio preload="metadata"></audio>`
  const audio = player.querySelector("audio")
  const play = player.querySelector("[data-play]")
  let index = 0

  const load = (next) => {
    index = (next + songs.length) % songs.length
    const song = songs[index]
    player.querySelector(".track").textContent = song.name
    player.querySelector(".muted").textContent = song.artist
    audio.src = song.src
    const art = player.querySelector(".art")
    art.replaceChildren()
    if (song.art) fetch(song.art).then((r) => (r.ok ? r.text() : "")).then((text) => ansi(art, text))
  }

  play.onclick = () => (audio.paused ? audio.play() : audio.pause())
  audio.onplay = () => (play.textContent = "⏸")
  audio.onpause = () => (play.textContent = "▶")
  audio.onended = () => {
    load(index + 1)
    audio.play()
  }
  player.querySelector("[data-previous]").onclick = () => load(index - 1)
  player.querySelector("[data-next]").onclick = () => load(index + 1)
  load(0)
}
