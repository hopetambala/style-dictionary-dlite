import StyleDictionary from 'style-dictionary';

// React Native expects one registered family. Keep the desktop fallback stack in CSS.
StyleDictionary.registerTransform({
  name: 'value/native-font-family',
  type: 'value',
  filter: token => token.$type === 'fontFamily' && typeof token.$value === 'string',
  transform: token => token.$value.split(',')[0].trim().replace(/^["']|["']$/g, ''),
});
