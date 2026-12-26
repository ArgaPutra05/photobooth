# Custom PNG Frames

Place transparent PNG frame overlays in this directory (`public/frames/`) and register them in `src/data/frames.ts` inside `CUSTOM_PNG_FRAMES`:

```ts
{
  id: 'my-custom-frame',
  name: 'My Custom Frame',
  description: 'Custom transparent PNG overlay.',
  slotCount: 2,
  aspectRatioLabel: '2:3',
  width: 1200,
  height: 1800,
  backgroundColor: 'transparent',
  jpgFallbackColor: '#FFFFFF',
  overlayImageUrl: '/frames/my-custom-frame.png',
  slots: [
    { x: 100, y: 100, width: 1000, height: 720, radius: 12 },
    { x: 100, y: 880, width: 1000, height: 720, radius: 12 },
  ],
}
```
