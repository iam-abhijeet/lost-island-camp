# Lost Island Camp

**Play now: https://iam-abhijeet.github.io/lost-island-camp/**

An original 3D co-op survival game for the browser, made in a soft, round clay style. Four friends wash up on a lost island after a storm. A rescue boat can reach them at dawn of day 8, but only if their signal bonfire is still burning. By day you gather and craft; every night the Gloom crawls out of the sea and the jungle to put the fire out.

Works on phones (touch controls) and laptops (keyboard and mouse, gamepad too). No install, no login.

## Modes

| Mode | What it is |
|---|---|
| Play solo | You plus 0 to 3 bot buddies. Works anywhere. |
| Host game | Opens an online camp with a 4-letter code and a Share link button. Up to 3 friends can join. Bots can fill empty slots. |
| Join game | Type a friend's 4-letter code to join their camp, even after the match has started. |

## How host and join work

1. One player opens the link and taps **Host game**. A 4-letter camp code appears.
2. The host taps **Share link** and sends it on WhatsApp or anywhere. The link carries the code, like `https://iam-abhijeet.github.io/lost-island-camp/?camp=ABCD`, so friends who open it join the camp straight away.
3. Or friends open the game, tap **Join game** and type the code.
4. Everyone picks a survivor and taps **Ready**. The host taps **Start**.

Players connect directly to each other (peer-to-peer WebRTC). A free public matchmaking server ([PeerJS](https://peerjs.com)) only introduces the devices to each other; the host's device runs the island. Nobody needs an account. If the host leaves, the camp ends.

## Survivors

| Survivor | Perk |
|---|---|
| Abhi, the Builder | Builds cost 25% less wood |
| Mira, the Scout | Runs 12% faster, picks extra berries |
| Bruno, the Big Guy | 40% more health, hits harder |
| Kiko, the Slinger | Sling shots do double damage and reload faster |

## How to play

- **Day (2 min):** gather wood, stone, fiber and berries into the shared team stash. Craft tools and build defences around the bonfire.
- **Night (75 s):** a wave of Gloom attacks the bonfire. Waves grow each night, and night 5 brings the Tide Crab boss.
- **Win:** survive night 7 and the rescue boat arrives.
- **Lose:** the bonfire goes out, or every player is down at once. Teammates can revive a downed friend by holding Use next to them.

Crafting: Stone Axe, Pickaxe, Spear, Sling, Torch, Bandage, Glow Charm. Building: Wood Wall, Spike Trap, Torch Post, Sling Tower, Bonfire upgrade.

## Controls

| | Laptop | Phone |
|---|---|---|
| Move | WASD | Left joystick |
| Camera | Mouse drag or arrow keys | Drag on the right side |
| Action (hit or gather) | Space or left click | Action button |
| Dodge | Shift | Dodge button |
| Use (eat, revive) | E | Use button |
| Sling | F | Sling button |
| Craft / Build | C / B | Craft / Build buttons |
| Rotate / cancel build | R / Q or Esc | |
| Pause | P | |

## Tech

- [three.js](https://threejs.org) r170; every model is built in code, nothing to download.
- One self-contained `index.html`, served as is by GitHub Pages.
- Online play: [PeerJS](https://peerjs.com) 1.5.4 over WebRTC.
- `qa/nettest.html` is a small connection test page: https://iam-abhijeet.github.io/lost-island-camp/qa/nettest.html

## Links

- Live game: https://iam-abhijeet.github.io/lost-island-camp/
- Repository: https://github.com/iam-abhijeet/lost-island-camp
- Also by the same author: [Orange City Rush](https://iam-abhijeet.github.io/Orange-City-Rush/)
