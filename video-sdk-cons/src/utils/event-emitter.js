import { EventEmitter } from 'events';

const appEventEmitter = new EventEmitter();

export default appEventEmitter;


export const _EVENT_EMITTER_EVENTS = {
    SESSION_CALL_ENDED: 'session_call_ended',
}