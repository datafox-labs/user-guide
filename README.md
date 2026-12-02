# DataFox Labs User Guides

## Images

Run `npm install` once, then `npm run images` after adding or changing screenshots in `docs/images/`, and commit the results.

- Screenshots wider than 1600 px are scaled down to 1600 px, which is still sharp on high-resolution screens.
- Each PNG is recompressed losslessly, and only replaced if the result is smaller. PNG links keep working.
- A lossless WebP copy, with the same pixels and usually 60–70% smaller, is written next to each PNG.

The guide pages load the `.webp` files, so reference new screenshots as `./images/<name>.webp`.
