import { server, youtube, constants } from "../../../lib/config";
import {
	getAllPlaylists2,
	getDiscussionPlaylists,
	getScholarsPlaylists,
	getShortVdoPlaylists,
	getTafseerPlaylists,
	getYoutubeVideoListByUrl,
} from "../../../lib/fetch";
import { useState, useEffect, useRef } from "react";
import Layout from "../../../components/layout";
import Meta from "../../../components/meta";
import PostCardVideo2 from "../../../components/card/post-card-video2";
import Loader from "../../../components/loader";
import fetcher from "../../../lib/lecturesFetcher";
import useOnScreen from "../../../hooks/useOnScreen";
import VideoModal from "../../../components/modal/VideoModal5";
import useSWRInfinite from 'swr/infinite';
import Link from "next/link";
// import ListIcon from "@mui/icons-material/List";
// import SortIcon from "@mui/icons-material/Sort";

const getKey = (pageIndex, previousPageData, playlistId) => {
	let pageToken = "";
	if (
		previousPageData !== null &&
		previousPageData.videoLists.nextPageToken !== null
	) {
		pageToken = `&pageToken=${previousPageData.videoLists.nextPageToken}`;
	}

	return `${youtube.url}/playlistItems?key=${youtube.key}&part=snippet&playlistId=${playlistId}&maxResults=${constants.DEFAULT_PAGE_LIMIT}${pageToken}`;
};

LectureList.title = "লেকচার সমগ্র";

export const generateVParam = (videoID, title) => {
    const formattedTitle = (title || "").split(" ").join("=$");
    return `${videoID}=$$=${formattedTitle}`;
};
  

export default function LectureList({
	initialVideos,
	initPlaylistId,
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
	const ref = useRef();
	const catRef = useRef();
	const isVisible = useOnScreen(ref);
	const pageTitle = "অন্যান্য শায়েখ";

	const { data, error, mutate, size, setSize, isValidating } = useSWRInfinite(
		(...args) => getKey(...args, initPlaylistId),
		fetcher,
		{ initialData: initialVideos, revalidateOnMount: false }
	);

	const datas = data ? [].concat(...data) : [];
	const isLoadingInitialData = !data && !error;
	const [modalTitle, setModalTitle] = useState(""); 
	const [selectedVideo, setSelectedVideo] = useState(null);
	const isLoadingMore =
		isLoadingInitialData ||
		(size > 0 && data && typeof data[size - 1] === "undefined");
	// const isEmpty = data?.[0]?.length === 0
	const numberOfPages = data?.[0]?.videoLists ? data[0].videoLists.numberOfPages : 0;
	const isReachingEnd = size === numberOfPages;
	const isRefreshing = isValidating && data && data.length === size;

	useEffect(() => {
		if (!isVisible || isReachingEnd || isLoadingMore || isRefreshing) return;

		const timer = setTimeout(() => {
			setSize((prev) => prev + 1);
		}, 250);

		return () => clearTimeout(timer);
	}, [isVisible, isReachingEnd, isLoadingMore, isRefreshing, setSize]);

	
	const parseVParam = (slug) => {
		const [videoID, title] = slug.split("=$$=");
		const videoTitle = title.split("=$").join(" ");
		return { videoID, videoTitle };
	  };

	useEffect(() => {
		const params = new URLSearchParams(window.location.search);
		const v = params.get("v");
	
		if (v) {
		  const { videoID, videoTitle } = parseVParam(v);
		  setModalTitle(videoTitle);
		  openModal({ id: videoID, title: videoTitle });
		}
	  }, []);


	  const openModal = (item) => {
		const id = item?.snippet?.resourceId?.videoId || item?.id;
		const title = item?.snippet?.title || item?.title || "Untitled";
		const description = item?.snippet?.description || item?.description || "No description available";
	
		const playlistId = initPlaylistId; 

		if (!id) {
			console.error("Invalid item structure, missing video ID:", item);
			return;
		}
	
		setSelectedVideo({ id, title, description, playlistId });
		setModalTitle(title);
	
		const urlParams = new URLSearchParams(window.location.search);
		urlParams.set("v", generateVParam(id, title));
		const updatedUrl = `${window.location.pathname}?${urlParams.toString()}`;
		window.history.replaceState(null, "", updatedUrl);
	};
	
	  const closeModal = () => {
		setSelectedVideo(null);
		setModalTitle("");
	
		const urlParams = new URLSearchParams(window.location.search);
		urlParams.delete("v");
		const updatedUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""}`;
		window.history.replaceState(null, "", updatedUrl);
	  };

	  	
	  useEffect(() => {
		const handler = (e) => {
		  // Close the category dropdown when clicking outside
		  if (catRef.current != null && !catRef.current.contains(e.target)) {
			setCatOpen(false);
		  }
		};
		
		document.body.addEventListener("mousedown", handler);
	  
		// Only load more data when the component is visible and there are more pages
	
	  
		// Cleanup event listener when the component is unmounted
		return () => document.body.removeEventListener("mousedown", handler);
	  }, [isVisible, isReachingEnd, isLoadingMore, size]);

	return (
		<>
			<Layout>
				<Meta
					title={pageTitle}
					description="তাফসীরুল কুরআনঃ লেকচার"
					url={`${server}/lectures/scholar/${initPlaylistId}`}
					image={`${server}/img/id/default_share.jpg`}
					type="website"
				/>

				<section className="cat-page-top cat-page-top-2">
					<div className="page-width">
						<div className="box">
							<h1>{pageTitle}</h1>
						</div>
					</div>
				</section>

				<section className={"cat-page-ctn cat-page-lectures"}>
					<div className="page-width">
						<div className="box">
							<div className="row row-r">
								{/*{isEmpty ? <p>No records found!</p> : null}*/}
								{(datas.length > 0 ? datas : initialVideos).map((data) => {
										return (
											data.videoLists.videos &&
											data.videoLists.videos.map((item) => {
												return (
													<div className="col col-r s12 m6 xl3" key={item.id}>
														<PostCardVideo2
															isTab={isTab}
															item={item.snippet}
															onClick={() => openModal(item)}
														/>
													</div>
												);
											})
										);
									})}
							</div>
						</div>
					</div>
				</section>

				<div ref={ref}>
					{isLoadingMore ? (
						<div className={"loader"}>
							<Loader />
						</div>
					) : (
						""
					)}
				</div>

				{isReachingEnd ? (
					""
				) : (
					<div style={{ margin: "20px 0px" }}>
						<center>
							<button onClick={() => setSize(size + 1)}>See more</button>
						</center>
					</div>
				)}
				{selectedVideo && (
						<VideoModal
						isOpen={!!selectedVideo}
						onClose={closeModal}
						videoId={selectedVideo.id}
						title={modalTitle}
						description={selectedVideo.description}
						playlistId={selectedVideo.playlistId}
					/>
				)}
			</Layout>
		</>
	);
}

let tafseerPlaylists = null;
let discussionPlaylists = null;
let shortVdoPlaylists = null;
let scholarsPlaylists = null;

export async function getStaticProps({ params }) {
	const playlistId = params.pid;
	const url = `${youtube.url}/playlistItems?key=${youtube.key}&part=snippet&playlistId=${playlistId}&maxResults=${constants.DEFAULT_PAGE_LIMIT}`;
	const videoLists = await getYoutubeVideoListByUrl(url);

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
			initialVideos: [videoLists],
			initPlaylistId: playlistId,

			tafseerPlaylists: tafseerPlaylists.playlists,
			discussionPlaylists: discussionPlaylists.playlists,
			shortVdoPlaylists: shortVdoPlaylists.playlists,
			scholarsPlaylists: scholarsPlaylists.playlists,
			tafseerPlaylistsTitle: tafseerPlaylists.playlistsTitle,
			discussionPlaylistsTitle: discussionPlaylists.playlistsTitle,
			shortVdoPlaylistsTitle: shortVdoPlaylists.playlistsTitle,
			scholarsPlaylistsTitle: scholarsPlaylists.playlistsTitle,
		},
		revalidate: 3600,
	};
}

export async function getStaticPaths() {
	const playlists = await getAllPlaylists2();

	const paths = playlists.playlists.map((playlist) => ({
		params: { pid: playlist.id },
	}));

	return {
		paths,
		fallback: "blocking",
	};
}
