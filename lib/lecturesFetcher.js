import { getYoutubeVideoListByUrl } from "../lib/fetch";
import { constants } from "./config";

export default async function (url) {
	const videosData = await getYoutubeVideoListByUrl(url);
	return videosData;
}
