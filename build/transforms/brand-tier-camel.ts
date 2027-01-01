import StyleDictionary from 'style-dictionary';
import { nativeTokenName } from '../names.ts';

StyleDictionary.registerTransform({
  name: 'name/brand-tier-camel',
  type: 'name',
  transform: (token: any) => {
    const tokenPath: string[] = token.path;
    const isPrimitive = tokenPath[0] === 'primitive';
    const tier = isPrimitive ? 'primitive' : 'semantic';
    const segments = isPrimitive ? tokenPath.slice(1) : tokenPath;
    return nativeTokenName(['tk-dlite', tier, ...segments].join('-'));
  },
});
