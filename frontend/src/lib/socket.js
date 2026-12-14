import { io } from "socket.io-client";
import { origin } from "@/services/ticketsService";

const socket = io(origin, { withCredentials: true, autoConnect: false });
export default socket;
