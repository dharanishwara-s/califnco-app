import auth from "@react-native-firebase/auth";
import firestore from "@react-native-firebase/firestore";
import messaging from "@react-native-firebase/messaging";

export { auth, firestore, messaging };
export const db = () => firestore();
export const serverTimestamp = () => firestore.FieldValue.serverTimestamp();
