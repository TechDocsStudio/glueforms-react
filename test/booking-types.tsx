import * as React from 'react';
import {BookingField, DateField, type BookingRules, type BookingValue} from '../dist/index.js';
const rules:BookingRules={version:1,timeZone:'UTC',durationMinutes:30,stepMinutes:30,leadTimeMinutes:0,horizonDays:14,weekly:{1:[['09:00','17:00']],2:[],3:[],4:[],5:[],6:[],7:[]},exceptions:{}};
const ref=React.createRef<HTMLFieldSetElement>();
const change=(value:BookingValue|null,reason:'input'|'selection'|'clear'|'constraint')=>void[value,reason];
const form=<form><BookingField name="visit" rules={rules} ref={ref} value={null} onValueChange={change}/><DateField name="birthday"/></form>;
void form;
