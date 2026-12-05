import { createContext, useContext } from 'react';
import { demoFriend } from './friendProfile';

export const FriendProfileContext = createContext(demoFriend);
export const useFriendProfile = () => useContext(FriendProfileContext);
