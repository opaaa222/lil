import asyncio
import json
import websockets

# აქ შევინახავთ ოთახებს (6-ნიშნა კოდებს) და დაკავშირებულ კლიენტებს
rooms = {}

async def signaling_server(websocket):
    room_code = None
    try:
        async for message in websocket:
            data = json.loads(message)
            action = data.get("action")

            # როცა მომხმარებელი ოთახში შემოდის
            if action == "join":
                room_code = data.get("room")
                if room_code not in rooms:
                    rooms[room_code] = set()
                rooms[room_code].add(websocket)
                print(f"მომხმარებელი შემოვიდა ოთახში: {room_code}")

            # როცა მონაცემებს (ვიდეოს კოორდინატებს) აგზავნის
            elif action in ["offer", "answer", "candidate"]:
                if room_code in rooms:
                    # ვუგზავნით ოთახში მყოფ *მეორე* მომხმარებელს
                    for client in rooms[room_code]:
                        if client != websocket:
                            await client.send(message)
    finally:
        # თუ ვინმე გაითიშა, ვშლით ოთახიდან
        if room_code in rooms and websocket in rooms[room_code]:
            rooms[room_code].remove(websocket)
            if len(rooms[room_code]) == 0:
                del rooms[room_code]
            print(f"მომხმარებელი გავიდა ოთახიდან: {room_code}")

async def main():
    async with websockets.serve(signaling_server, "localhost", 8765):
        print("სერვერი ჩაირთო! უსმენს პორტზე: 8765...")
        await asyncio.Future()  # სერვერი იმუშავებს შეუფერხებლად

if __name__ == "__main__":
    asyncio.run(main())