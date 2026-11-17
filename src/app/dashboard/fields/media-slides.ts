// Field descriptions for the slides that carry pictures, video or code.
import type { SlideSpec } from './types';
import { DIRECTION_FIELD } from './types';

export const MEDIA_SLIDE_SPECS: Record<string, SlideSpec> = {
  image: {
    label: 'One picture',
    group: 'Pictures and video',
    blurb: 'A single image with a caption.',
    fields: [
      { kind: 'image', key: 'src', label: 'Picture', required: true },
      { kind: 'text', key: 'alt', label: 'Description for screen readers', required: true, help: 'Say what the picture shows. Not optional.' },
      { kind: 'text', key: 'caption', label: 'Caption', help: 'Optional. Printed under the picture.' },
      DIRECTION_FIELD,
    ],
    defaults: { src: '', alt: '' },
  },

  'image-row': {
    label: 'Pictures side by side',
    group: 'Pictures and video',
    blurb: 'Two or three pictures in a row, one per click unless you say otherwise.',
    fields: [
      {
        kind: 'group', key: 'images', label: 'Pictures', itemLabel: 'Picture',
        fields: [
          { kind: 'image', key: 'src', label: 'Picture', required: true },
          { kind: 'text', key: 'alt', label: 'Description for screen readers', required: true },
          { kind: 'text', key: 'caption', label: 'Caption' },
          { kind: 'long', key: 'prompt', label: 'Prompt that made it', help: 'Optional. Shown as the prompt behind the picture.' },
        ],
      },
      {
        kind: 'toggle', key: 'atOnce', label: 'Show them all on one click',
        help: 'Off means one click per picture, so a before and after pair does not land together.',
      },
      { kind: 'number', key: 'maxWidth', label: 'Largest width in pixels', help: 'Optional.' },
      DIRECTION_FIELD,
    ],
    defaults: { images: [] },
  },

  'image-swap': {
    label: 'Before and after, same frame',
    group: 'Pictures and video',
    blurb: 'One picture replaced by another in place, on the second click.',
    fields: [
      { kind: 'image', key: 'first.src', label: 'First picture', required: true },
      { kind: 'text', key: 'first.alt', label: 'First description for screen readers', required: true },
      { kind: 'text', key: 'first.caption', label: 'First caption' },
      { kind: 'image', key: 'second.src', label: 'Second picture', required: true },
      { kind: 'text', key: 'second.alt', label: 'Second description for screen readers', required: true },
      { kind: 'text', key: 'second.caption', label: 'Second caption' },
      { kind: 'text', key: 'firstLabel', label: 'Label on the first', help: 'Optional, such as "Before".' },
      { kind: 'text', key: 'secondLabel', label: 'Label on the second', help: 'Optional, such as "After".' },
      DIRECTION_FIELD,
    ],
    defaults: { first: { src: '', alt: '' }, second: { src: '', alt: '' } },
  },

  'image-compare': {
    label: 'Slider comparison',
    group: 'Pictures and video',
    blurb: 'Two pictures under a slider the audience can drag.',
    fields: [
      {
        kind: 'group', key: 'images', label: 'Pictures', itemLabel: 'Picture',
        help: 'Add two or more. The slider compares whichever two you pick below.',
        fields: [
          { kind: 'image', key: 'src', label: 'Picture', required: true },
          { kind: 'text', key: 'label', label: 'Short label', required: true, help: 'Shown on the picker, so keep it to a word or two.' },
          { kind: 'text', key: 'alt', label: 'Description for screen readers', required: true },
        ],
      },
      { kind: 'imageRef', key: 'left', label: 'Starts on the left', from: 'images' },
      { kind: 'imageRef', key: 'right', label: 'Starts on the right', from: 'images' },
      { kind: 'text', key: 'caption', label: 'Caption' },
      { kind: 'toggle', key: 'zoomable', label: 'Let the audience zoom in' },
      DIRECTION_FIELD,
    ],
    defaults: { images: [{ src: '', label: 'Before', alt: '' }, { src: '', label: 'After', alt: '' }], left: 0, right: 1 },
  },

  'interleaved-parts': {
    label: 'Text and pictures in sequence',
    group: 'Pictures and video',
    blurb: 'Alternating words and images, one per click, in the order they came.',
    fields: [
      {
        kind: 'group', key: 'parts', label: 'Parts', itemLabel: 'Part',
        fields: [
          {
            kind: 'choice', key: 'kind', label: 'Kind', options: [
              { value: 'text', label: 'Words' },
              { value: 'image', label: 'A picture' },
            ],
          },
          { kind: 'long', key: 'text', label: 'Text', showIf: v => v.kind === 'text' },
          { kind: 'image', key: 'src', label: 'Picture', showIf: v => v.kind === 'image' },
          { kind: 'text', key: 'alt', label: 'Description for screen readers', showIf: v => v.kind === 'image' },
        ],
      },
      { kind: 'text', key: 'note', label: 'Note underneath', help: 'Optional.' },
      DIRECTION_FIELD,
    ],
    defaults: { parts: [] },
  },

  media: {
    label: 'Video or looping GIF',
    group: 'Pictures and video',
    blurb: 'A screen recording or a meme. Silent unless you turn the sound up.',
    fields: [
      { kind: 'image', key: 'src', label: 'File', required: true, help: 'A video or GIF from this deck’s own files.' },
      { kind: 'text', key: 'alt', label: 'Description for screen readers', required: true },
      { kind: 'text', key: 'caption', label: 'Caption' },
      { kind: 'number', key: 'maxWidth', label: 'Largest width in pixels', help: 'Optional.' },
      { kind: 'number', key: 'volume', label: 'Volume', min: 0, max: 1, help: 'Between 0 and 1. Leave empty for silent.' },
      { kind: 'number', key: 'speed', label: 'Playback speed', help: 'Optional. 1 is normal, 2 is twice as fast.' },
      { kind: 'number', key: 'trimEnd', label: 'Seconds to cut off the end', help: 'Optional.' },
      DIRECTION_FIELD,
    ],
    defaults: { src: '', alt: '' },
  },

  'media-row': {
    label: 'Clips side by side',
    group: 'Pictures and video',
    blurb: 'Two or more recordings playing together at the same rate.',
    fields: [
      {
        kind: 'group', key: 'items', label: 'Clips', itemLabel: 'Clip',
        fields: [
          { kind: 'image', key: 'src', label: 'File', required: true },
          { kind: 'text', key: 'alt', label: 'Description for screen readers', required: true },
          { kind: 'text', key: 'caption', label: 'Caption' },
        ],
      },
      { kind: 'text', key: 'caption', label: 'Caption for the whole row' },
      { kind: 'number', key: 'speed', label: 'Playback speed', help: 'Applies to every clip.' },
      { kind: 'number', key: 'volume', label: 'Volume', min: 0, max: 1, help: 'Leave empty for silent.' },
      DIRECTION_FIELD,
    ],
    defaults: { items: [] },
  },

  'demo-video': {
    label: 'The built-in demo video',
    group: 'Pictures and video',
    blurb: 'The fixed demo clip the deck already ships with. Nothing to fill in.',
    fields: [DIRECTION_FIELD],
    defaults: {},
  },

  'code-block': {
    label: 'A file',
    group: 'Code',
    blurb: 'Shown as a file rather than as prose, with optional notes beside it.',
    fields: [
      { kind: 'text', key: 'filename', label: 'File name', help: 'Optional. Printed as the tab above the code.' },
      { kind: 'code', key: 'code', label: 'Contents', required: true },
      { kind: 'text', key: 'note', label: 'Note underneath', help: 'Optional.' },
      { kind: 'lines', key: 'annotations', label: 'Notes beside lines', itemLabel: 'Note' },
      DIRECTION_FIELD,
    ],
    defaults: { code: '' },
  },
};
