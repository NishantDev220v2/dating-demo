/**
 * The Realtime Database functions the app uses, from Firebase or, in the public demo (NEXT_PUBLIC_DEMO_MODE=true),
 * from the demo stand-in (./demo-rtdb.ts), so the demo never needs or touches a Firebase project.
 */
import * as firebase from "firebase/database";
import * as demo from "./demo-rtdb";
import { DEMO_MODE } from "@/lib/demo";

type Real = typeof firebase;
const impl = (DEMO_MODE ? demo : firebase) as unknown as Pick<Real, "ref" | "onValue" | "get" | "set" | "push" | "onDisconnect">;

export const ref = impl.ref;
export const onValue = impl.onValue;
export const get = impl.get;
export const set = impl.set;
export const push = impl.push;
export const onDisconnect = impl.onDisconnect;
