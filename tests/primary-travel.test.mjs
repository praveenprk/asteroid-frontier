import test from 'node:test';
import assert from 'node:assert/strict';
import {newPrimaryMission,commissionPrimary,primaryTravelReason,launchPrimary,validPrimary} from '../src/simulation/primary-mission.mjs';
import {newExpeditions} from '../src/simulation/expeditions.mjs';
test('primary can visit exhausted Jupiter without creating reserves',()=>{const m=newPrimaryMission(),p={cargo:0,cap:1240,x:0,y:0},fleet=[],e=newExpeditions();e.deposits.trojans=0;commissionPrimary(m);assert.equal(primaryTravelReason(m,p,fleet,'trojans'),'');assert.ok(launchPrimary(m,p,fleet,'trojans',e));assert.equal(m.phase,'outbound');assert.equal(e.deposits.trojans,0);assert.ok(validPrimary(m))});
test('personal travel still requires commission, valid sector, cargo room and unloaded drones',()=>{const m=newPrimaryMission(),p={cargo:0,cap:40};assert.match(primaryTravelReason(m,p,[],'trojans'),/Commission/);commissionPrimary(m);assert.match(primaryTravelReason(m,p,[],'invalid'),/valid destination/);assert.match(primaryTravelReason(m,{cargo:40,cap:40},[],'trojans'),/Unload/);assert.match(primaryTravelReason(m,p,[{cargo:1}],'trojans'),/drones/)});
