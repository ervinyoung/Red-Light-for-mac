<p align="center">
  <img src="docs/img/icon.png" width="128" height="128" alt="Red Light app icon">
</p>

<h1 align="center">Red Light for Mac</h1>

<p align="center">
  <b>There's more to your Mac than macOS lets on.</b><br>
  Your screen can go all the way to red. Your keyboard can go four steps darker than macOS's dimmest. Red Light unlocks both, then sets them for you every night.
</p>

<p align="center">
  <a href="https://redlightformac.com/"><picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/btn-site-dark.png" width="196" height="44">
    <img src="docs/img/btn-site-light.png" width="196" height="44" alt="Visit the website">
  </picture></a>
</p>
<p align="center">
  <sub>Ten nights free, then $29 once · Apple silicon · macOS 26 or later</sub>
</p>

<p align="center">
  <a href="https://redlightformac.com/"><img src="docs/img/hero.jpg" alt="The Red Light panel open from the macOS menu bar at night, with sliders for Red, Keyboard Backlight and Turn Off After Inactivity, and Pause" width="100%"></a>
</p>

It was in your Mac all along. The display can go past Night Shift's orange, all the way to red. The keyboard
can go four levels below macOS's dimmest. Red Light unlocks both, and sets them for you every night from a panel
in the menu bar.

## Past Night Shift. All the way to red.

At its warmest, Night Shift measured 2,837 K on an iPad
([Nagare et al., Lighting Research & Technology, 2019](https://doi.org/10.1177/1477153517748189)). No
measurement on a Mac has been published. Shown on a display, that color needs the blue channel at about 39% and
the green at about 70% (computed from the color temperature).

Red Light's single Red slider goes further. At 60%, the blue channel is off and green is at 60%. From 60% to
100%, green goes down to 17.5%. Night Shift's warmest is about Red at 37%. The rest of the slider is past it.

Red fades in over 30 minutes from sunset and back out at sunrise.

| | Night Shift | Red Light |
| --- | --- | --- |
| Blue channel at the warmest setting | About 39% (computed from 2,837 K, measured on an iPad) | 0% from Red 60% |
| Goes on to deep red | No | Yes, from Red 60% to 100% |
| Keyboard backlight below macOS's minimum | No | Four levels, down to 1/27 |
| Follows the room's light | No | Yes, with an ambient light sensor |
| Learns from your adjustments | No | Yes |
| Steps aside for full-screen video | No | Yes |

## Keep it low key

macOS's dimmest keyboard setting isn't the dimmest your keyboard can go. Red Light adds four Extra Dim levels
below it:

| Level | Share of macOS's minimum |
| --- | --- |
| Extra Dim 4 | About 2/5 |
| Extra Dim 3 | About 1/6 |
| Extra Dim 2 | About 1/14 |
| Extra Dim 1 | 1/27 |

The keys switch off after inactivity and come back when you type or move the pointer, so you can find them in
the dark without pressing one.

## Second nature

Red Light lives in the menu bar. One click opens a Control Center-style panel in Liquid Glass with three
sliders: Red, Keyboard Backlight and Turn Off After Inactivity. A switch at the top turns it on and off, like
Wi-Fi.

Most nights you won't need the panel. Your Night sets Red and the keyboard from the light in your room and the
hour. Every change you make teaches it, for that time of night in that kind of room. It starts fresh in the
morning. It steps aside for full-screen video, and design apps like Figma and Photoshop can get true colors too.
Following the room needs a Mac with an ambient light sensor, like a MacBook.

## Install Red Light

Red Light requires a Mac with Apple silicon and macOS 26 or later. It is free for ten nights, then $29 once.

1. Download [Red-Light.dmg](https://github.com/ervinyoung/Red-Light-for-mac/releases/latest/download/Red-Light.dmg), and then drag **Red Light** to **Applications**.
2. Open **Red Light**.

## Uninstall Red Light

To remove Red Light, follow these steps:

1. In the Red Light panel, turn off the switch.
2. In **Red Light Settings**, click **Quit Red Light**.
3. Drag **Red Light** from the **Applications** folder to the Trash.
4. To stop the sunset scheduler, run the following command in Terminal:

   ```sh
   launchctl bootout gui/$(id -u)/com.ervinyoung.redlight; rm ~/Library/LaunchAgents/com.ervinyoung.redlight.plist
   ```

5. Optional: To delete your settings, run the following command:

   ```sh
   rm -r ~/Library/Application\ Support/RedLight
   ```

<sub>Red Light is not a medical device and is not affiliated with Apple. Mac, macOS and Night Shift are trademarks of Apple Inc., registered in the U.S. and other countries.</sub>
