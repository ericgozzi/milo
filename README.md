<h1 align="center">Mi-Lo</h1>

<p align="center">
  <b>A psychoanalyst made of rules. A cat made of demands.<br>And a machine that shows you every thought it has.</b>
</p>

<p align="center">
  <a href="https://ericgozzi.github.io/milo/"><b>▶&nbsp; Open the door</b></a>
  &nbsp;·&nbsp; <a href="#how-a-sentence-is-made">How it thinks</a>
  &nbsp;·&nbsp; <a href="WALKTHROUGH.md">Walkthrough (spoilers)</a>
</p>

<p align="center">
  <a href="https://ericgozzi.github.io/milo/"><img src="docs/mi-lo.gif" width="900" alt="A door opens, and the room behind it draws itself line by line: a window, a clock, a bookcase and a 1960s computer. Somebody writes “My mother is afraid of my cat”, and the machine answers “Who else in your family is afraid of your cat?” Then the view flies into the machine, where a colourful factory weighs every word."></a>
</p>

In 1966, ELIZA turned people's sentences around and gave them back as questions. People told it everything.

Mi-Lo does the same, in a room with a window, a clock, a bookcase and an ink blot. Behind it there is **no language model, no training and no chance**: only written rules, and you can walk through every one of them while they work.

Then a cat climbs through the window and steals a part of the machine.

## How a sentence is made

Press **Enter its thinking system** and you are inside. Your message rides a small train through the factory that answers it:

<p align="center"><img src="docs/factory.png" width="900" alt="Six rooms of a colourful factory. The cutter cuts the sentence into words, the scales weigh them and “mother” wins, the sieve finds a pattern that fits, the mirror turns “my” into “your”, the drawers keep the sentence for later, and the press prints the question."></p>

1. **The cutter** takes the sentence apart.
2. **The scales** weigh every word. *Mother* is heavier than *afraid*.
3. **The sieve** tries patterns until one fits.
4. **The mirror** turns *my* into *your*. This is the whole trick, and it has been since 1966.
5. **The drawers** keep something for later, when you have nothing to say.
6. **The press** prints the question.

You can take words out of your message and watch the answer change. Nothing in there is an illustration: it is the real trace of the real answer.

## Everybody here thinks differently

You can talk to everything in the room, and go inside all of it.

<table>
  <tr>
    <td width="50%"><img src="docs/inside-cat.png" alt="A black house under water, with fish, and one yellow room with a cat in front of a mirror"><br><b>The cat</b> is a house under water. Your words are a mouse that runs from room to room until one of them wakes him up.</td>
    <td width="50%"><img src="docs/inside-clock.png" alt="Gears inside a clock, with the questions “Is it for somebody?” and “Does it want to go backwards?”"><br><b>The clock</b> is a row of wheels. Each one is a question, and he only answers yes or no.</td>
  </tr>
  <tr>
    <td><img src="docs/inside-book.png" alt="A pop-up paper landscape with two pictures of a grinning cat on a circular path"><br><b>The books</b> are paper landscapes. They quote themselves, word for word, and a few of them are hiding something.</td>
    <td><img src="docs/inside-picture.png" alt="A folded sheet with an ink blot, and five earlier blots on a washing line"><br><b>The picture</b> becomes whatever you see in it. The ink is made from the letters that you type.</td>
  </tr>
  <tr>
    <td><img src="docs/inside-you.png" alt="A corridor with doors. Behind the open one hang portraits called “your sister” and “your grandfather”"><br><b>And you.</b> At the end, there is a door to one more inside.</td>
    <td><img src="docs/door.png" alt="A door with a sign: Welcome to psychoanalysis. Mi-Lo will help you."><br><b>It starts here.</b> The door is open.</td>
  </tr>
</table>

## The story

<img src="docs/report.png" width="300" align="right" alt="An example of the report that Mi-Lo writes at the end, about an invented patient">

- **Six quests and an ending.** Every part that the cat steals breaks the machine, and the whole room with it. Without its wheel, the machine stops in the middle of a
- **You solve them by talking**, to the cat, to the clock, and to books that were there long before computers.
- **The real world is in the room.** If you choose a city, its weather is in the window. Earthquakes, the space station and the moon arrive as news.
- **A report at the end**, written by Mi-Lo about you, from your own words. You can black them out before you show it to anybody.
- **Sound**, if you want it, made in the browser without a single recording.

- **Keep an eye on your mouse.** The cat does.

Only have two minutes? Write `demo` to Mi-Lo. You get the finished visit of an invented patient, with everything open. It does give away the ending.

<br clear="right">

<p align="center"><img src="docs/broken.png" width="900" alt="The same room, broken in four ways: with everything crooked and a machine whose parts are called Teapot and Soup, as a mirror image, with bad reception, and half erased"></p>

<p align="center">Without the lamp, the tube, the antenna and the tape reel.</p>

## What you say stays with you

There is no server and no account. The conversation is kept in your browser, and you can switch that off or erase it.

What the page asks the outside world for: weather ([Open-Meteo](https://open-meteo.com)), earthquakes ([USGS](https://earthquake.usgs.gov)), the space station ([Where the ISS at?](https://wheretheiss.at)), solar storms ([NOAA](https://www.swpc.noaa.gov)), and sometimes a single word from your message on [Wikipedia](https://en.wikipedia.org), which you can switch off too.

> **Mi-Lo is a game and not a doctor.** If somebody writes that they want to hurt themselves, it drops the act, stops the story and points to real help at [findahelpline.com](https://findahelpline.com). That rule comes before all the others.

## Run it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer.

```sh
git clone https://github.com/ericgozzi/milo.git
cd milo
npm install
npm run dev
```

`npm test` checks the engines, and `npm run build` makes the finished page in `dist`. Every push to `main` is tested, built and published by [a GitHub Action](.github/workflows/pages.yml).

| | |
|---|---|
| [`src/engine`](src/engine) | What everybody says, and why. Plain JavaScript, no dependencies, no randomness. Mi-Lo's rules are in [`script.js`](src/engine/script.js). |
| [`src/inside`](src/inside) | The thinking systems that you can enter |
| [`src/scene`](src/scene) | The room, the machine and the cat, drawn line by line on a canvas |
| [`src/components`](src/components) | The interface, in Vue and Tailwind |
| [`test`](test) | The tests |

## Why “Mi-Lo”?

Ask it. It likes that question.
