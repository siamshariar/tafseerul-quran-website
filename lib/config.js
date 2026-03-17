export const server =
	!process.env.NODE_ENV || process.env.NODE_ENV === "development"
		? "http://localhost:3000"
		: "https://www.tafseerulquran.com";

export const youtubeKeys = {
	key1: "AIzaSyAVMIqvCjbRUG2kcixyh-0nLnOUwODde8I", // SKTV
	key2: "AIzaSyAQloloue5rcCWzXP9PNCGem3ahj_IjsGI", // SKTV
	key3: "AIzaSyDSP_td9vshULh2_oOk5Pg8tPKGtuttrdM",
	key4: "AIzaSyCPFBnQ0DvnJ98dkz0D8ausUjtqo2icFuQ",
	key5: "AIzaSyCOSFNTeT2hYrQh5Yf3-YXJHKJ2HY58A5g",
	key6: "AIzaSyBoyuCs2_24frkLE6Qx-a-XlSMIHXsYgvg",
};

export const youtube = {
	url: "https://www.googleapis.com/youtube/v3",
	key: youtubeKeys.key4,
	// channelID: 'UCbMys3ID_1S8D1mZuYkoG2A',
	// uploadPlaylistID: 'UUbMys3ID_1S8D1mZuYkoG2A'
	channelID: "UC3kG-1vBavgcATRxs0XRFQw",
	uploadPlaylistID: "UU3kG-1vBavgcATRxs0XRFQw",
	playlistChannelID: "UC3kG-1vBavgcATRxs0XRFQw",
};

export const constants = {
	DEFAULT_PAGE_LIMIT: 48,
	MAX_YOUTUBE_PAGE_LIMIT: 50,
	YOUTUBE_RELATED_VIDEOS_PAGE_LIMIT: 4,
	YOUTUBE_HOME_PAGE_RECENT_VIDEOS: 4,
	SOME_IMPORTANT_LECTURES: 6,
	MX_ALL_STATIC_VIDEO_PAGE: 100,
	BOOKS_PER_REQ: 8,
	HOME_BANNER_VIDEOS: 5,
	VIDEOS_PER_SPECIFIED_PLAYLIST: 12,
	HOME_QUOTE_VIDEO_ID: "qabzW8COe7k",
};

export const headerDropdown = {
	tafseerCol: 3,
	discussionCol: 2,
	shortVdoCol: 2,
};

export const receiverEmail = "nsbjmosque@gmail.com";
export const emailSenderName = "DIT Web Client";
