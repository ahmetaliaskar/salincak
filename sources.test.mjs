import test from 'node:test';
import assert from 'node:assert/strict';
import {apaHTML} from './sources.js';

test('APA kaynakçasında kısaltılmış ve tam sayfa aralıkları',()=>{
  for(const [pages,expected] of [
    ['375-81','375–381'],['1493–506','1493–1506'],['123-9','123–129'],
    ['198-02','198–202'],['99-105','99–105'],['375–381','375–381'],
    ['110 - 112, 115-7','110–112, 115–117'],['S375-81','S375–S381'],
    ['e120-e128','e120–e128'],['7201190010p1-7201190010p10','7201190010p1–7201190010p10'],
    ['e5556699','e5556699'],['68','68'],
  ]) {
    const item={journal:'Journal',title:'Title',year:2024,pages,doi:'10.1000/test-123-4'};
    const html=apaHTML(item);
    assert.ok(html.includes(', '+expected+'.'),pages+' → '+html);
    assert.ok(html.includes('https://doi.org/10.1000/test-123-4'));
  }
});
