// Catálogo Astrocade importado de libretro-thumbnails (24 jogos).
import { mkCatalog } from "./catalog-shared";
const rows: [string, string][] = [
["Pirate's Chase", "https://www.picclickimg.com/7DkAAOSwwMZfOWlI/Bally-Astrocade-Videocade-Game-Cartridge-Pirates-Chase.webp"],
["Artillery Duel", "https://i.ebayimg.com/images/g/0ZQAAeSwYfNpXJkT/s-l1600.jpg"],
["Bally Pin", "https://www.arcadeartwork.org/action.php?id=56321&part=e&download"],
["Blast Droids", "https://retrozona.net/media/119458"],
["Checkmate", "https://i.ytimg.com/vi_webp/KOrslFpEvGI/sddefault.webp"],
["Clowns and Brickyard", "https://images.launchbox-app.com/r2_f8f717a9-64ce-4cdc-898d-6eca59927933.jpg"],
["Cosmic Raiders", "https://www.giantbomb.com/a/uploads/scale_medium/16/164924/3341785-8754225673-4473-.png"],
["Demolition Derby", "https://images.launchbox-app.com/r2_8532ac74-5705-4aa7-a7df-dd5bc88f5f69.jpg"],
["Dog Patch", "https://myvideogamelist-com.s3.amazonaws.com/assets/boxart/43738.jpg"],
["Football", "https://images.igdb.com/igdb/image/upload/t_cover_big/co3tie.jpg"],
["Galactic Invasion", "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co3uy1.jpg"],
["Grand Prix", "https://images.launchbox-app.com/r2_8532ac74-5705-4aa7-a7df-dd5bc88f5f69.jpg"],
["Ms. Candyman", "https://media.retro.gold/Bally_-_Astrocade/Named_Snaps/ms_candyman.jpg"],
["Munchee", "https://i0.wp.com/ausretrogamer.com/wp-content/uploads/2015/02/Bally_1.png?w=570&ssl=1"],
["Sea Devil", "https://retrocollection.s3.fr-par.scw.cloud/media-pool/377907e9e52383c44e985dbd7af676f17f25144c.png"],
["Soccer", "https://images.igdb.com/igdb/image/upload/t_cover_big/co42uw.webp"],
["Solar Conqueror", "https://cdn.thegamesdb.net/images/thumb/boxart/front/62373-1.jpg"],
["Space Fortress", "https://www.retroplace.com/pics/astrocade/packshots/187016--space-fortress.png"],
["Speedway", "https://cdn.thegamesdb.net/images/thumb/boxart/front/135294-1.jpg"],
["Star Battle", "https://i.ebayimg.com/00/s/MTIwMFgxNjAw/z/Ws8AAOSwVPNlVvL2/$_12.JPG?set_id=880000500F"],
["Tennis", "https://images.launchbox-app.com/60b760ea-2a17-4fc8-931a-3f2ab9403530.png"],
["The Incredible Wizard", "https://bustletonpa.paymore.com/cdn/shop/files/1770243930251acqjo85.jpg?v=1770243945&width=416"],
["Tornado Baseball", "https://images.launchbox-app.com/r2_6d146d3b-4dd8-4a89-90fb-085312bca340.jpg"],
["Treasure Cove", "https://retrocollection.s3.fr-par.scw.cloud/media-pool/da97fae20c771c979d5b92d66fe300513c9059d8.png"],
];
export const catalog = mkCatalog(rows, "Astrocade", "retro8", false);
