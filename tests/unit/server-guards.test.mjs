import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createGuestRegistry} from '../../server/guest-registry.mjs';
import {createRateLimiter} from '../../server/request-limits.mjs';
import {createRoomEvents} from '../../server/room-events.mjs';

test('la capacidad de invitados es reutilizable tras caducar y las identidades no se reciclan', ()=>{
  let time=0;
  const guests=createGuestRegistry({now:()=>time,ttlMs:100,maxGuests:1});
  const a=guests.issue();
  const identity=guests.authenticate('Bearer '+a.token);
  assert.ok(identity.subject);
  assert.equal(guests.issue(),null);
  assert.equal(guests.authenticate('Bearer '+identity.subject),null);
  time=100;
  assert.equal(guests.authenticate('Bearer '+a.token),null);
  const b=guests.issue();
  assert.notEqual(guests.authenticate('Bearer '+b.token).subject,identity.subject);
});

test('el rate limit no permite evadir el cupo con nuevas claves durante la ventana', ()=>{
  let time=0;
  const take=createRateLimiter({now:()=>time,limit:2,maxKeys:2,windowMs:100});
  assert.equal(take('a'),true);
  assert.equal(take('a'),true);
  assert.equal(take('a'),false);
  assert.equal(take('b'),true);
  assert.equal(take('c'),false);
  time=100;
  assert.equal(take('a'),true);
  assert.equal(take('c'),true);
});

test('un envío grande puede drenar; un cliente lento no acumula instantáneas ilimitadas',()=>{
  let seq=1;
  const rooms={snapshot:()=>({accepted:true,seq,snapshot:{seq,status:'active'}})};
  const events=createRoomEvents({rooms,now:()=>0,maxStreams:2,maxStreamsPerGuest:1});
  const body=[];
  const response=Object.assign(new EventEmitter(),{
    writeHead(){},flushHeaders(){},write(value){body.push(value);return false;},
    destroy(){this.destroyed=true;this.emit('close');},end(){this.writableEnded=true;this.emit('close');}
  });
  try {
    assert.equal(events.subscribe({subject:'a',expiresAt:100},'r',response),true);
    assert.equal(response.destroyed,undefined);
    assert.equal(body.length,1);
    response.emit('drain');
    seq++;
    events.publish('r');
    assert.equal(body.length,2);
    seq++;
    events.publish('r');
    assert.equal(response.destroyed,true);
    assert.equal(body.length,2);
  } finally {events.close();}
});

test('un stream bloqueado se libera aunque no cambie la sala y el servicio cerrado no admite más',async()=>{
  let now=0;
  const rooms={snapshot:()=>({accepted:true,seq:1,snapshot:{seq:1,status:'active'}})};
  const events=createRoomEvents({rooms,now:()=>now,maxStreams:1,maxStreamsPerGuest:1,
    heartbeatMs:5,maxBlockedMs:10});
  const response=Object.assign(new EventEmitter(),{
    writeHead(){},flushHeaders(){},write(){return false;},
    destroy(){this.destroyed=true;this.emit('close');},end(){this.writableEnded=true;this.emit('close');}
  });
  const identity={subject:'a',expiresAt:100};
  try {
    assert.equal(events.subscribe(identity,'r',response),true);
    now=11;
    const until=Date.now()+1000;
    while(!response.destroyed&&Date.now()<until)await new Promise(r=>setTimeout(r,5));
    assert.equal(response.destroyed,true);
    events.close();
    assert.equal(events.subscribe(identity,'r',response),false);
  } finally {events.close();}
});
