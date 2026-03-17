import { youtube, constants, youtubeKeys } from "./config";
import { articles } from "../data/articles";
import { books } from "../data/books";
import { organizations } from "../data/organizations";
import { papers } from "../data/papers";
import { tafseers } from "../data/tafseers";
import { date } from "./format";
import {
	tafseerPlaylists,
	discussionPlaylists,
	shortVdoPlaylists,
	scholarsPlaylists,
} from "../data/playlists";

// simple in-memory cache to reduce duplicate YouTube API requests
const YOUTUBE_CACHE_DURATION_MS = 5 * 60 * 1000; // 5 minutes
const youtubeCache = new Map();

// Rate limit / dedupe outgoing YouTube requests to avoid quota bursts.
const REQUEST_DELAY_MS = 250;
let lastRequestAt = 0;
const inFlightRequests = new Map();

const rateLimitedFetch = async (url) => {
	if (inFlightRequests.has(url)) {
		return inFlightRequests.get(url);
	}

	const promise = (async () => {
		const now = Date.now();
		const wait = Math.max(0, REQUEST_DELAY_MS - (now - lastRequestAt));
		if (wait > 0) {
			await new Promise((resolve) => setTimeout(resolve, wait));
		}

		lastRequestAt = Date.now();
		try {
			return await getYoutubeResponseByUrl(url);
		} finally {
			inFlightRequests.delete(url);
		}
	})();

	inFlightRequests.set(url, promise);
	return promise;
};

const getCachedJson = async (url) => {
	const cached = youtubeCache.get(url);
	if (cached && Date.now() - cached.timestamp < YOUTUBE_CACHE_DURATION_MS) {
		return cached.data;
	}

	const response = await rateLimitedFetch(url);
	const data = await response.json();

	if (response.ok) {
		youtubeCache.set(url, {
			data,
			timestamp: Date.now(),
		});
	}

	return data;
};

// articles
const filterArticles = (items) => {
	let filtered = [];
	items.forEach((item) => {
		let obj = {
			id: item.id,
			postSlug: item.postSlug,
			postTitle: item.postTitle,
			postDate: item.postDate,
			postExcerpt: item.postExcerpt,
		};
		filtered.push(obj);
	});
	return filtered;
};

export const getHomeArticles = async () => {
	const items = articles.filter((item) => item.home === "1");
	return filterArticles(items);
};

export const getArticles = () => {
	return filterArticles(articles);
};

export const getRelatedArticles = () => {
	const items = articles.filter((item) => item.related === "1");
	return filterArticles(items);
};

export const getArticleDetails = (slug) => {
	const items = articles.filter((item) => item.postSlug === slug);
	return items[0];
};

// books
const filterBooks = (items) => {
	let filtered = [];
	items.forEach((item) => {
		let obj = {
			id: item.id,
			imageSrc: item.imageSrc,
			bookName: item.bookName,
			bookText: item.bookText,
			bookSlug: item.bookSlug,
		};
		filtered.push(obj);
	});
	return filtered;
};

// export const getAllBookCategories = async () => {
// 	return book_cats;
// };
// export const getBookCatTitle = async (param) => {
// 	if (param !== "all") {
// 		const items = book_cats.filter((item) => item.slug === param);
// 		return items[0].title;
// 	} else return "বই সমূহ";
// };
export const bookFetcher = async (...args) => {
	return await getBooksByCategory(JSON.parse(args));
};
// export const getBooksByCategory = async (obj) => {
// 	let currentPage = obj.currentPage;
// 	let categoryId = obj.categoryId;
// 	let dataSet = [];

// 	if (categoryId == "all") {
// 		dataSet = books;
// 	} else {
// 		// dataSet = books.filter((item) => item.category_slug == categoryId);
// 		dataSet = books.filter((item) => item.category_slug.includes(categoryId));
// 	}

// 	const totalItems = dataSet.length;
// 	let maxResult = constants.BOOKS_PER_REQ ? constants.BOOKS_PER_REQ : 8;
// 	// let maxResult = 1000;
// 	const numberOfPages = Math.ceil(totalItems / maxResult);
// 	// console.log(numberOfPages);

// 	let index, offSet;

// 	if (currentPage == 1 || currentPage <= 0) {
// 		index = 0;
// 		offSet = maxResult;
// 	} else if (currentPage > dataSet.length) {
// 		index = currentPage - 1;
// 		offSet = dataSet.length;
// 	} else {
// 		index = currentPage * maxResult - maxResult;
// 		offSet = index + maxResult;
// 	}

// 	const slicedItems = dataSet.slice(index, offSet);

// 	return { bookItems: slicedItems, numberOfPages, currentPage };
// };

// --------------------------
export const getBooks = () => {
	return filterBooks(books);
};

export const getRelatedBooks = () => {
	const items = books.filter((item) => item.related === "1");
	return filterBooks(items);
};

export const getBookDetails = (slug) => {
	const items = books.filter((item) => item.bookSlug === slug);
	return items[0];
};

export const getHomeRecentLectures = async () => {
	const url = `${youtube.url}/playlistItems?key=${youtube.key}&part=snippet&playlistId=${youtube.uploadPlaylistID}&maxResults=${constants.YOUTUBE_HOME_PAGE_RECENT_VIDEOS}`;
	const videoLists = await getYoutubeVideoListByUrl(url);

	return videoLists;
};

export const getHomeBannerVideos = async () => {
	let videos = [];
	let videoStatistics = {};
	let videoIds = "";
	let videoItems = [];

	const getListAndStats = async () => {
		videoItems.forEach((item, i) => {
			const title = item.snippet.title.toString();
			// TODO: Have to fix Private watch in better way
			if (
				title === "Private watch" ||
				title === "Private video" ||
				title === "Deleted video"
			) {
				// TODO: Have to fix Private watch in better way
			} else {
				// TODO: If there thumbnail then DISPLAY A DEFAULT THUMBNAIL
				let image =
					typeof item.snippet.thumbnails.high !== "undefined"
						? item.snippet.thumbnails.high.url
						: "";
				let obj = {
					id: item.snippet.resourceId.videoId,
					image: image,
					thumbnails: item.snippet.thumbnails,
					title: title,
					date: item.snippet.publishedAt,
					playlistId: item.snippet.playlistId,
				};
				if (item.snippet.description.toLowerCase().includes("#live")) {
					videos.push(obj);
					videoIds += item.snippet.resourceId.videoId;
					if (i < 49) {
						videoIds += ",";
					}
				}
			}
		});

		// console.log(videoIds);
		const statsURL = `${youtube.url}/videos?key=${youtube.key}&part=statistics&id=${videoIds}&maxResults=${constants.MAX_YOUTUBE_PAGE_LIMIT}`;
		const statsRes = await getYoutubeResponseByUrl(statsURL);

		const videoStats = await statsRes.json();
		// console.log(videoStats);

		videoStats.items.forEach((item) => {
			videoStatistics[item.id] = item.statistics.viewCount;
		});

		videoIds = "";
		videoItems = [];
	};

	const url = `${youtube.url}/playlistItems?key=${youtube.key}&part=snippet&playlistId=${youtube.uploadPlaylistID}&maxResults=${constants.MAX_YOUTUBE_PAGE_LIMIT}`;
	// const lectures = await getYoutubeVideoListByUrl(url);

	const response = await getYoutubeResponseByUrl(url);
	let videosData = await response.json();
	videoItems = await videosData.items;
	const nextPageToken = (await videosData.nextPageToken) || null;
	const totalVideos = await videosData.pageInfo.totalResults;
	const numberOfPages = Math.ceil(totalVideos / constants.DEFAULT_PAGE_LIMIT);

	await getListAndStats();

	let newURL = url + `&pageToken=${nextPageToken}`;
	let newRes = await getYoutubeResponseByUrl(newURL);
	videosData = await newRes.json();
	videoItems = await videosData.items;

	await getListAndStats();

	let videoLists = {
		nextPageToken: nextPageToken,
		numberOfPages: numberOfPages,
		videos: videos,
		videoStats: videoStatistics,
	};

	return {
		videoLists,
	};

	// return {
	// 	videoLists: lectures.videoLists.videos,
	// 	videoStats: lectures.videoLists.videoStats,
	// };
	// return lectures;
};
export const getVideosByPlaylistId = async (id) => {
	const url = `${youtube.url}/playlistItems?key=${youtube.key}&part=snippet&playlistId=${id}&maxResults=${constants.YOUTUBE_HOME_PAGE_RECENT_VIDEOS}`;
	const videoLists = await getYoutubeVideoListByUrl(url);
	return videoLists;
};

// organizations
const filterOrganizations = (items) => {
	let filtered = [];
	items.forEach((item) => {
		let obj = {
			id: item.id,
			orgName: item.orgName,
			imageSrc: item.imageSrc,
			orgExcerpt: item.orgExcerpt,
		};
		filtered.push(obj);
	});
	return filtered;
};

export const getHomeOrganizations = async () => {
	const items = organizations.filter((item) => item.home === "1");
	return filterOrganizations(items);
};

export const getOrganizations = async () => {
	return filterOrganizations(organizations);
};

export const getOrganizationDetails = async (id) => {
	const items = organizations.filter((item) => item.id === id);
	return items[0];
};

// papers
const filterPapers = (items) => {
	let filtered = [];
	items.forEach((item) => {
		let obj = {
			id: item.id,
			catURL: item.catURL,
			catText: item.catText,
			postSlug: item.postSlug,
			postTitle: item.postTitle,
			postDate: item.postDate,
		};
		filtered.push(obj);
	});
	return filtered;
};

export const getHomePapers = async () => {
	const items = papers.filter((item) => item.home === "1");
	return filterPapers(items);
};

export const getPapers = () => {
	return filterPapers(papers);
};

export const getRelatedPapers = () => {
	const items = papers.filter((item) => item.related === "1");
	return filterPapers(items);
};

export const getPaperDetails = (slug) => {
	const items = papers.filter((item) => item.postSlug === slug);
	return items[0];
};

// tafseers
const filterTafseers = (items) => {
	let filtered = [];
	items.forEach((item) => {
		let obj = {
			id: item.id,
			imageSrc: item.imageSrc,
			catURL: item.catURL,
			catText: item.catText,
			postSlug: item.postSlug,
			postTitle: item.postTitle,
			postDate: item.postDate,
		};
		filtered.push(obj);
	});
	return filtered;
};

export const getTafseers = () => {
	return filterTafseers(tafseers);
};

export const getRelatedTafseers = () => {
	const items = tafseers.filter((item) => item.related === "1");
	return filterTafseers(items);
};

export const getTafseerDetails = (slug) => {
	const items = tafseers.filter((item) => item.postSlug === slug);
	return items[0];
};

// fetch playlists directly from youtube
export const getAllPlaylists2 = async () => {
	const url = `${youtube.url}/playlists?key=${youtube.key}&part=snippet&channelId=${youtube.playlistChannelID}&maxResults=${constants.MAX_YOUTUBE_PAGE_LIMIT}`;
	const res = await getYoutubeResponseByUrl(url);

	let data = await res.json();
	let items = await data.items;
	const total = await data.pageInfo.totalResults;

	if (total > 50) {
		const numberOfRequests = Math.ceil(total / 50);
		for (let i = 1; i < numberOfRequests; i++) {
			let newURL = url + `&pageToken=${data.nextPageToken}`;
			// let newRes = await fetch(newURL);
			let newRes = await getYoutubeResponseByUrl(newURL);
			data = await newRes.json();
			let newItems = await data.items;
			items = items.concat(newItems);
		}
	}

	let playlists = [];
	let playlistsTitle = {};

	let obj = {
		id: youtube.uploadPlaylistID,
		title: "লেকচার সমগ্র",
	};
	playlists.push(obj);
	playlistsTitle[youtube.uploadPlaylistID] = "লেকচার সমগ্র";

	items.forEach((item, i) => {
		// console.log("id-" + i + ":", item.id);
		let obj = {
			id: item.id,
			title: item.snippet.title,
		};
		playlists.push(obj);
		playlistsTitle[item.id] = item.snippet.title;
	});

	return {
		playlists,
		playlistsTitle,
	};
};

const filterPlaylists = (items) => {
	let playlists = [];
	let playlistsTitle = {};

	items.forEach((item) => {
		let obj = {
			id: item.id,
			name: item.name,
			channelId: item.channelId,
		};
		playlists.push(obj);
		playlistsTitle[item.id] = item.name;
	});

	return {
		playlists,
		playlistsTitle,
	};
};

//fetch playlists from json (local data)
export const getTafseerPlaylists = async () => {
	return filterPlaylists(tafseerPlaylists);
};
export const getDiscussionPlaylists = async () => {
	return filterPlaylists(discussionPlaylists);
};
export const getShortVdoPlaylists = async () => {
	return filterPlaylists(shortVdoPlaylists);
};
export const getScholarsPlaylists = async () => {
	return filterPlaylists(scholarsPlaylists);
};

export const getYoutubeVideoListByUrl = async (url) => {
	const videosData = await getCachedJson(url);

	let videoLists = {
		nextPageToken: videosData.nextPageToken || null,
		totalVideos: videosData.pageInfo.totalResults,
		numberOfPages: Math.ceil(
			videosData.pageInfo.totalResults / constants.DEFAULT_PAGE_LIMIT
		),
		videos: videosData.items,
	};
	return {
		videoLists,
	};
};

export const getRelatedYoutubeVideoListByUrl = async (url) => {
	const videosData = await getCachedJson(url);
	const videoItems = await videosData.items;
	const nextPageToken = (await videosData.nextPageToken) || null;
	const totalVideos = await videosData.pageInfo.totalResults;
	const numberOfPages = Math.ceil(totalVideos / constants.DEFAULT_PAGE_LIMIT);
	let videos = [];
	let videoIds = "";

	videoItems.forEach((item) => {
		if (typeof item.snippet != "undefined") {
			const title = item.snippet.title.toString();
			// TODO: Have to fix Private watch in better way
			if (title != "Private watch") {
				// TODO: sometimes thumbnails can be missing. AD A DEFAULT THUMBNAIL
				let image =
					typeof item.snippet.thumbnails.high !== "undefined"
						? item.snippet.thumbnails.high.url
						: "";
				let obj = {
					id: item.id.videoId,
					image: image,
					title: title,
					date: item.snippet.publishedAt,
					playlistId: item.snippet.playlistId,
				};
				videos.push(obj);
				videoIds += "," + item.id.videoId;
			}
		}
	});

	const statsURL = `${youtube.url}/videos?key=${youtube.key}&part=statistics&id=${videoIds}&maxResults=${constants.DEFAULT_PAGE_LIMIT}`;
	const videoStats = await getCachedJson(statsURL);
	let videoStatistics = {};

	videoStats.items.forEach((item) => {
		videoStatistics[item.id] = item.statistics.viewCount;
	});

	let videoLists = {
		nextPageToken: nextPageToken,
		numberOfPages: numberOfPages,
		videos: videos,
		videoStats: videoStatistics,
	};

	return {
		videoLists,
	};
};

export const getUploadPlaylistVideos = async () => {
	const url = `${youtube.url}/playlistItems?key=${youtube.key}&part=snippet&playlistId=${youtube.uploadPlaylistID}&maxResults=${constants.MAX_YOUTUBE_PAGE_LIMIT}`;

	let data = await getCachedJson(url);
	let videoItems = await data.items;
	const total = await data.pageInfo.totalResults;
	console.log("total videos:" + total);
	let videoIdList = [];

	if (total > 50) {
		const numberOfRequests = Math.ceil(constants.MX_ALL_STATIC_VIDEO_PAGE / 50);
		for (let i = 1; i < numberOfRequests; i++) {
			let newURL = url + `&pageToken=${data.nextPageToken}`;
			data = await getCachedJson(newURL);
			let newItems = await data.items;
			videoItems = videoItems.concat(newItems);
		}
	}

	videoItems.forEach((item) => {
		if (typeof item != "undefined") {
			const title = item.snippet.title.toString();
			// TODO: Have to fix Private watch
			if (
				title === "Private watch" ||
				title === "Private video" ||
				title === "Deleted video"
			) {
				// TODO: Have to fix Private watch in better way
			} else {
				let obj = {
					id: item.snippet.resourceId.videoId,
				};
				videoIdList.push(obj);
			}
		}
	});

	return {
		videoIdList,
	};
};

export const getYoutubeVideoDetailsByUrl = async (url) => {
	const data = await getCachedJson(url);

	let title;
	let description;
	let publishedDate;
	let image;
	let viewCount;

	try {
		if (typeof data.items != "undefined") {
			title = data.items[0].snippet.title;
			description = data.items[0].snippet.description;
			publishedDate = date(data.items[0].snippet.publishedAt);

			image =
				typeof data.items[0].snippet.thumbnails.high !== "undefined"
					? data.items[0].snippet.thumbnails.high.url
					: "";
			viewCount =
				typeof data.items[0].statistics !== "undefined"
					? data.items[0].statistics.viewCount
					: "";
		}
	} catch (error) {
		console.error(error);
	}

	return {
		title,
		description,
		publishedDate,
		image,
		viewCount,
	};
};

const replaceYoutubeKeyFromUrl = (url, key) => {
	const newUrl = url.replace(
		new RegExp("key([^&]*)&", "gm"),
		"key=" + key + "&"
	);
	return newUrl;
};

const fetchUrl = async (url) => {
	return await fetch(url);
};

export const getYoutubeResponseByUrl = async (url) => {
	let res = await fetchUrl(url);
	const currentKey = youtube.key;
	// console.log("currentKey", res.status, currentKey);

	// Status code 403 if "key" quota limit exceed
	if (res.status == 403) {
		// If key1 limit exceed then we will change current key by next one and so on
		for (let key in youtubeKeys) {
			if (currentKey !== youtubeKeys[key]) {
				youtube.key = youtubeKeys[key];
				res = await fetchUrl(replaceYoutubeKeyFromUrl(url, youtube.key));
				if (res.status == 200) {
					break;
				}
			}
		}
	}

	return res;
};

// search option
export const getYoutubeSearchVideosByUrl = async (url) => {
	const videosData = await getCachedJson(url);
	const videoItems = await videosData.items;
	const nextPageToken = (await videosData.nextPageToken) || null;
	const totalVideos = await videosData.pageInfo.totalResults;
	const numberOfPages = Math.ceil(totalVideos / constants.DEFAULT_PAGE_LIMIT);
	let videos = [];
	let videoIds = "";

	videoItems.forEach((item) => {
		const title = item.snippet.title.toString();
		// TODO: Have to fix Private watch in better way
		if (
			title === "Private watch" ||
			title === "Private video" ||
			title === "Deleted video"
		) {
			// TODO: Have to fix Private watch in better way
		} else {
			// TODO: If there thumbnail then DISPLAY A DEFAULT THUMBNAIL
			let image =
				typeof item.snippet.thumbnails.high !== "undefined"
					? item.snippet.thumbnails.high.url
					: "";
			let obj = {
				id: item.id.videoId,
				image: image,
				title: title,
				date: item.snippet.publishedAt,
				//playlistId: item.snippet.playlistId,
			};
			videos.push(obj);
			videoIds += "," + item.id.videoId;
		}
	});

	const statsURL = `${youtube.url}/videos?key=${youtube.key}&part=statistics&id=${videoIds}&maxResults=${constants.DEFAULT_PAGE_LIMIT}`;

	const statsRes = await getYoutubeResponseByUrl(statsURL);

	const videoStats = await statsRes.json();
	let videoStatistics = {};

	videoStats.items.forEach((item) => {
		videoStatistics[item.id] = item.statistics.viewCount;
	});

	let videoLists = {
		nextPageToken: nextPageToken,
		numberOfPages: numberOfPages,
		videos: videos,
		videoStats: videoStatistics,
	};

	return {
		videoLists,
	};
};

export const getHomeRecentVideos = async () => {
	let videoIds = "";
	let videoItems = [];

	let videoList = {
		Tafseer: {
			title: "তাফসীর",
			videos: [],
		},
		Halaka: {
			title: "হালাকা",
			videos: [],
		},
		Short_video: {
			title: "শর্ট ভিডিও",
			videos: [],
		},
		Sirat: {
			title: "সীরাত",
			videos: [],
		},
		Khutbah: {
			title: "খুতবাহ",
			videos: [],
		},
	};
	let videoStatistics = {};

	const getListAndStats = async () => {
		videoItems.forEach((item, i) => {
			if (typeof item != "undefined") {
				// console.log(item);
				const title = item.snippet.title.toString();
				// TODO: Have to fix Private watch
				if (
					title == "Private watch" ||
					title == "Private video" ||
					title == "Deleted video"
				) {
					// TODO: Have to fix Private watch in better way
				} else {
					let image =
						typeof item.snippet.thumbnails.high !== "undefined"
							? item.snippet.thumbnails.high.url
							: "";
					let obj = {
						id: item.snippet.resourceId.videoId,
						image: image,
						title: title,
						date: item.snippet.publishedAt,
						playlistId: item.snippet.playlistId,
					};
					// videoIds += item.snippet.resourceId.videoId;

					if (item.snippet.description.toLowerCase().includes("#tafseer")) {
						videoList.Tafseer.videos.push(obj);
						videoIds += item.snippet.resourceId.videoId;
						if (i < 49) {
							videoIds += ",";
						}
					}
					if (item.snippet.description.toLowerCase().includes("#halaka")) {
						videoList.Halaka.videos.push(obj);
						videoIds += item.snippet.resourceId.videoId;
						if (i < 49) {
							videoIds += ",";
						}
					}
					if (item.snippet.description.toLowerCase().includes("#short_video")) {
						videoList.Short_video.videos.push(obj);
						videoIds += item.snippet.resourceId.videoId;
						if (i < 49) {
							videoIds += ",";
						}
					}
					if (item.snippet.description.toLowerCase().includes("#sirat")) {
						videoList.Sirat.videos.push(obj);
						videoIds += item.snippet.resourceId.videoId;
						if (i < 49) {
							videoIds += ",";
						}
					}
					if (item.snippet.description.toLowerCase().includes("#khutbah")) {
						videoList.Khutbah.videos.push(obj);
						videoIds += item.snippet.resourceId.videoId;
						if (i < 49) {
							videoIds += ",";
						}
					}
				}
			}
		});
		// console.log(videoIds);
		const statsURL = `${youtube.url}/videos?key=${youtube.key}&part=statistics&id=${videoIds}&maxResults=${constants.MAX_YOUTUBE_PAGE_LIMIT}`;
		const statsRes = await getYoutubeResponseByUrl(statsURL);

		const videoStats = await statsRes.json();
		// console.log(videoStats);

		videoStats.items.forEach((item) => {
			videoStatistics[item.id] = item.statistics.viewCount;
		});

		videoIds = "";
		videoItems = [];
	};

	const url = `${youtube.url}/playlistItems?key=${youtube.key}&part=snippet&playlistId=${youtube.uploadPlaylistID}&maxResults=${constants.MAX_YOUTUBE_PAGE_LIMIT}`;
	const res = await getYoutubeResponseByUrl(url);
	let data = await res.json();
	videoItems = await data.items;

	await getListAndStats();

	let newURL = url + `&pageToken=${data.nextPageToken}`;
	// let newRes = await fetch(newURL);
	let newRes = await getYoutubeResponseByUrl(newURL);
	data = await newRes.json();
	videoItems = await data.items;
	// let newItems = await data.items;
	// videoItems = videoItems.concat(newItems);
	await getListAndStats();

	return { videoList, videoStatistics };
};

export const getSpecifiedPlaylistsVideosId = async (playlists) => {
	let videoIdList = [];
	// let videoItems = [];
	for (let i = 0; i < playlists.length; i++) {
		const url = `${youtube.url}/playlistItems?key=${youtube.key}&part=snippet&playlistId=${playlists[i].id}&maxResults=${constants.VIDEOS_PER_SPECIFIED_PLAYLIST}`;
		const res = await getYoutubeResponseByUrl(url);
		let data = await res.json();
		let items = await data.items;

		try {
			if (typeof items != "undefined") {
				items.forEach((item) => {
					if (typeof item != "undefined") {
						const title = item.snippet.title.toString();
						// TODO: Have to fix Private watch
						if (
							title == "Private watch" ||
							title == "Private video" ||
							title == "Deleted video"
						) {
							// do nothing
						} else {
							let obj = {
								id: item.snippet.resourceId.videoId,
								pid: playlists[i].id,
							};
							videoIdList.push(obj);
						}
					}
				});
			}
		} catch (error) {
			console.error(error);
		}
	}

	// console.log(videoIdList);
	return {
		videoIdList,
	};
};

/***********************/
/*    opt screens      */
/***********************/
export const getOptHomeImages = async () => {
	const items = tafseers.slice(3, 6);
	return filterTafseers(items);
};

export const getOptHomeBlogs = async () => {
	const items = tafseers.slice(0, 4);
	return filterTafseers(items);
};

const quotes = [
	// {
	// 	id: 1,
	// 	image: "/img/slider/01.jpg",
	// 	text: "দুনিয়ার মানুষকে খুশি করা কঠিন,খুশি রাখা আরও কঠিন। আর আল্লাহু তায়ালাকে খুশি করা খুবই  সহজ, খুজি রাখা আরও বেশি সহজ।",
	// 	author: "ড. খোন্দকার আব্দুল্লাহ জাহাঙ্গীর (রাহি.)",
	// },
	{
		id: 2,
		image: "/img/slider/02.jpg",
		text: "আমরা কোন দিন মাযহাবের বিরুদ্ধে বলিনি তবু আমাদেরকে লা মাযহাবী বলা হয়, আমরা শিরক ও বিদ'আত এর বিরুদ্ধে কথা বলি তাই আমাদের বলা উচিত ছিল লা শিরকি, লা বিদ'আতি",
		author: "ড. মোহাম্মাদ ইমাম হোসাইন",
	},
	{
		id: 3,
		image: "/img/slider/02.jpg",
		text: "আমাদের দাওয়াত, শিরকমুক্ত তাওহীদি ঈমান বিদ‍‌‌‌‌‌‌‌‌‌‌’আত মুক্ত সুন্নাতী আ’মাল। লা শীরকি লা বিদাতী।",
		author: "ড. মোহাম্মাদ ইমাম হোসাইন",
	},
];

export const getOptHomeQuotes = async () => {
	const items = quotes.slice(0, 3);
	return items;
};

export const getOptHomeBooks = async () => {
	const items = books.filter((item) => item.opt_home === "1");
	return filterBooks(items);
};

/***********************/
/*     homepage 3      */
/***********************/
export const getHome3Posts4 = async () => {
	const items = tafseers.slice(0, 4);
	return filterTafseers(items);
};
