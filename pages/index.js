import { constants, server, youtube } from "../lib/config";
import {
	getOptHomeQuotes,
	getTafseerPlaylists,
	getDiscussionPlaylists,
	getShortVdoPlaylists,
	getScholarsPlaylists,
	getYoutubeResponseByUrl,
} from "../lib/fetch";

import Layout from "../components/layout";
import Meta from "../components/meta";
import HomeBooks from "../components/home/books";
import { useEffect, useState } from "react";
import HomeQuoteSlider from "../components/home2/quote-slider";
import BannerSlider from "../components/home/banner-slider";
// import Quote1 from "../components/home/quote1";
import HomeRecentLectures from "../components/home/recent-lectures";
import { books } from "../data/books";
// import { homePlaylist } from "../data/playlists";

export default function Home({
	first100Videos,
	homeBooks,
	quotes,
	tafseerPlaylists,
	discussionPlaylists,
	shortVdoPlaylists,
	scholarsPlaylists,
	tafseerPlaylistsTitle,
	discussionPlaylistsTitle,
	shortVdoPlaylistsTitle,
	scholarsPlaylistsTitle,
	isTab,
}) {
	const [isSmScr, setIsSmScr] = useState(false);

	useEffect(() => {
		if (typeof window !== "undefined") {
			// set isSmScr depending on screen size
			const x = window.matchMedia("(max-width: 600px)");
			if (x.matches) {
				setIsSmScr(true);
			} else {
				setIsSmScr(false);
			}
			x.onchange = () => {
				if (x.matches) {
					setIsSmScr(true);
				} else {
					setIsSmScr(false);
				}
			};
		}
	}, []);

	return (
		<>
			<Layout page="homepage">
				<Meta
					title=""
					description="তাফসীরুল কুরআন এ ওয়েব সাইটটি সম্পূর্ণরূপে বিশুদ্ধ ঈমান ও আমলের দাওয়াতী ওয়েবসাইট। আমাদের আক্বীদাহ আহলুস সুন্নাহ ওয়াল জামা‘আতের আক্বীদাহ। আমাদের মানহাজ সালাফে সালেহীনদের মানহাজ। আমাদের দাওয়াত শিরকমুক্ত, কুফরমুক্ত, নিফাক্বমুক্ত ও বিদ‘আতমুক্ত ঈমান ও আমলের উপর প্রতিষ্ঠিত। তাওহীদ ও সুন্নাত ভিত্তিক ঈমান ও আমল গড়ে তোলাই আমাদের লক্ষ্য।"
					url={server}
					image={`${server}/img/id/default_share.jpg`}
					type="website"
				/>
				{/* <HomeBanner /> */}
				<BannerSlider
					first100Videos={first100Videos}
					isSmScr={isSmScr}
					isTab={isTab}
				/>
				{/* <Quote1 isTab={isTab} /> */}

				{/*{recentUploads.videoLists.videos.length > 0 && (*/}
				{/*	<HomeRecentLectures*/}
				{/*		title={"সাম্প্রতিক ভিডিও"}*/}
				{/*		link={`/lectures/${youtube.uploadPlaylistID}`}*/}
				{/*		lectures={recentUploads.videoLists}*/}
				{/*		stats={recentUploads.videoLists.videoStats}*/}
				{/*		isSmScr={isSmScr}*/}
				{/*		isTab={isTab}*/}
				{/*	/>*/}
				{/*)}*/}
				<HomeRecentLectures
					tag="#tafseer"
					title="তাফসীর"
					link={`/lectures/tafseer/PLrIXHGCtjCasz8aLZW1RRxOCtMTnxxk4c`}
					first100Videos={first100Videos}
					isSmScr={isSmScr}
					isTab={isTab}
				/>
				<HomeRecentLectures
					tag="#halaka"
					title="হালাকা"
					link={`/lectures/PLrIXHGCtjCaveTTZNZE96-yJFu-PHh_H-`}
					first100Videos={first100Videos}
					isSmScr={isSmScr}
					isTab={isTab}
				/>
				<HomeRecentLectures
					tag="#short_video"
					title="শর্ট ভিডিও"
					link={`/lectures/PLrIXHGCtjCavZUXDLW08-yHXgbgRmNF2j`}
					first100Videos={first100Videos}
					isSmScr={isSmScr}
					isTab={isTab}
				/>
				<HomeRecentLectures
					tag="#sirat"
					title="সীরাত"
					link={`/lectures/PLrIXHGCtjCautR06S-tWXRS_EuwaXMH_o`}
					first100Videos={first100Videos}
					isSmScr={isSmScr}
					isTab={isTab}
				/>
				<HomeRecentLectures
					tag="#khutbah"
					title="খুতবাহ"
					link={`/lectures/PLrIXHGCtjCauqeGssSUB_fqAPTatIbds6`}
					first100Videos={first100Videos}
					isSmScr={isSmScr}
					isTab={isTab}
				/>

				<HomeBooks books={homeBooks} isSmScr={isSmScr} isTab={isTab} />
				<HomeQuoteSlider quotes={quotes} />
			</Layout>
		</>
	);
}

let tafseerPlaylists = null;
let discussionPlaylists = null;
let shortVdoPlaylists = null;
let scholarsPlaylists = null;
let homeBooks = null;
let quotes = null;

export async function getStaticProps() {
	const url = `${youtube.url}/playlistItems?key=${youtube.key}&part=snippet&playlistId=${youtube.uploadPlaylistID}&maxResults=${constants.MAX_YOUTUBE_PAGE_LIMIT}`;
	const first50res = await getYoutubeResponseByUrl(url);
	const first50Data = await first50res.json();

	const first50Items = Array.isArray(first50Data.items) ? first50Data.items : [];
	let second50Items = [];

	if (first50Data.nextPageToken) {
		const newURL = `${url}&pageToken=${first50Data.nextPageToken}`;
		const second50res = await getYoutubeResponseByUrl(newURL);
		const second50Data = await second50res.json();
		second50Items = Array.isArray(second50Data.items) ? second50Data.items : [];
	}

	const first100Videos = [...first50Items, ...second50Items];

	if (!homeBooks) {
		homeBooks = books.filter((item) => item.home === "1");
	}
	if (!quotes) {
		quotes = await getOptHomeQuotes();
	}

	if (!tafseerPlaylists) {
		tafseerPlaylists = await getTafseerPlaylists();
	}
	if (!discussionPlaylists) {
		discussionPlaylists = await getDiscussionPlaylists();
	}
	if (!shortVdoPlaylists) {
		shortVdoPlaylists = await getShortVdoPlaylists();
	}
	if (!scholarsPlaylists) {
		scholarsPlaylists = await getScholarsPlaylists();
	}

	return {
		props: {
			first100Videos,
			homeBooks,
			quotes,
			tafseerPlaylists: tafseerPlaylists.playlists,
			discussionPlaylists: discussionPlaylists.playlists,
			shortVdoPlaylists: shortVdoPlaylists.playlists,
			scholarsPlaylists: scholarsPlaylists.playlists,
			tafseerPlaylistsTitle: tafseerPlaylists.playlistsTitle,
			discussionPlaylistsTitle: discussionPlaylists.playlistsTitle,
			shortVdoPlaylistsTitle: shortVdoPlaylists.playlistsTitle,
			scholarsPlaylistsTitle: scholarsPlaylists.playlistsTitle,
		},
		revalidate: 21600,
	};
}
