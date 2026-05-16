import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Image,
  Alert,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import Video from 'react-native-video';
import { useFocusEffect } from "@react-navigation/native";
import Header from "../../../components/Header";
import { showToast } from "../../../utils/functions/commons";
import axiosInstance from "../../../utils/axios";
import { COLORS } from "../../../utils/constants";

const { width } = Dimensions.get('window');

export default function ExploreList({ navigation }) {
  const [explorePosts, setExplorePosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Fetch explore posts
  const fetchExplorePosts = async (page = 1, isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await axiosInstance.get(
        `/v1/cons/explore/list?page=${page}&limit=10`
      );
      console.log("response ===>", response);
      if (response?.code === 200) {
        if (isRefresh || page === 1) {
          setExplorePosts(response.result.posts || []);
        } else {
          setExplorePosts(prev => [...prev, ...(response.result.posts || [])]);
        }
        setPagination(response.result.pagination || {});
      } else {
        showToast(response?.message || "Failed to fetch explore posts", "error");
      }
    } catch (error) {
      console.log("Fetch explore posts error:", error);
      showToast(error.message || "An error occurred while fetching posts", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Load more posts
  const loadMore = () => {
    if (pagination.hasNextPage && !loading) {
      fetchExplorePosts(pagination.currentPage + 1);
    }
  };

  // Refresh posts
  const onRefresh = () => {
    fetchExplorePosts(1, true);
  };

  // Delete post
  const deletePost = (postId) => {
    Alert.alert(
      "Delete Post",
      "Are you sure you want to delete this post?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setLoading(true);
              const response = await axiosInstance.delete(`/v1/cons/explore/delete/${postId}`);
              
              if (response?.code === 200) {
                showToast("Post deleted successfully", "success");
                // Remove the deleted post from the list
                setExplorePosts(prev => prev.filter(post => post._id !== postId));
              } else {
                showToast(response?.message || "Failed to delete post", "error");
              }
            } catch (error) {
              console.log("Delete post error:", error);
              showToast("Failed to delete post", "error");
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  // Navigate to add explore
  const navigateToAdd = () => {
    navigation.navigate("AddExplore");
  };

  // Focus effect to refresh data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchExplorePosts(1, true);
    }, [])
  );

  // Calculate responsive height based on media dimensions
  const calculateMediaHeight = (mediaItem) => {
    if (!mediaItem || !mediaItem.width || !mediaItem.height) {
      return 280; // Default height
    }
    
    const aspectRatio = mediaItem.height / mediaItem.width;
    const containerWidth = width - 32; // Account for padding
    const calculatedHeight = containerWidth * aspectRatio;
    
    // Set min and max height constraints
    const minHeight = 200;
    const maxHeight = 400;
    
    return Math.max(minHeight, Math.min(maxHeight, calculatedHeight));
  };

  // Render media preview
  const renderMediaPreview = (item) => {
    console.log("Item data:", JSON.stringify(item, null, 2));
    
    // Get the first media item from the media array
    const mediaItem = item.media && item.media.length > 0 ? item.media[0] : null;
    const mediaUrl = mediaItem ? mediaItem.url : null;
    const mediaType = mediaItem ? mediaItem.type : null;
    
    const isVideo = item.postType === 'video'|| mediaType === 'video';
    const isImage = item.postType === 'image' || mediaType === 'image';
    
    // Calculate responsive height
    const mediaHeight = calculateMediaHeight(mediaItem);
    
    if (isVideo && mediaUrl) {
      const dynamicStyles = {
        mediaContainer: { ...styles.mediaContainer, height: mediaHeight },
        mediaPreview: { ...styles.mediaPreview, height: mediaHeight },
        videoContainer: { ...styles.videoContainer, height: mediaHeight },
        thumbnail: { ...styles.thumbnail, height: mediaHeight },
        thumbnailContainer: { ...styles.thumbnailContainer, height: mediaHeight },
      };

      return (
        <TouchableOpacity
          style={dynamicStyles.mediaContainer}
          onPress={() => setPlayingVideoId(playingVideoId === item._id ? null : item._id)}
        >
          {playingVideoId === item._id ? (
            <Video
              source={{ uri: mediaUrl }}
              style={dynamicStyles.mediaPreview}
              controls={true}
              resizeMode="cover"
              paused={playingVideoId !== item._id}
              onEnd={() => setPlayingVideoId(null)}
            />
          ) : (
            <View style={dynamicStyles.mediaPreview}>
              {item.videoThumbnail ? (
                <View style={dynamicStyles.thumbnailContainer}>
                  <Image source={{ uri: item.videoThumbnail }} style={dynamicStyles.thumbnail} />
                  <View style={styles.playButtonOverlay}>
                    <Text style={styles.playIcon}>▶</Text>
                  </View>
                </View>
              ) : (
                <View style={dynamicStyles.videoContainer}>
                  <Video
                    source={{ uri: mediaUrl }}
                    style={dynamicStyles.mediaPreview}
                    controls={false}
                    resizeMode="cover"
                    paused={true}
                    muted={true}
                  />
                  <View style={styles.playButtonOverlay}>
                    <Text style={styles.playIcon}>▶</Text>
                  </View>
                </View>
              )}
            </View>
          )}
        </TouchableOpacity>
      );
    } else if (isImage && mediaUrl) {
      const dynamicStyles = {
        mediaContainer: { ...styles.mediaContainer, height: mediaHeight },
        mediaPreview: { ...styles.mediaPreview, height: mediaHeight },
      };

      return (
        <TouchableOpacity style={dynamicStyles.mediaContainer}>
          <Image source={{ uri: mediaUrl }} style={dynamicStyles.mediaPreview} />
        </TouchableOpacity>
      );
    } else {
      // Fallback for posts without media
      const displayType = 
                         item.postType === 'video' ? 'Video' : 
                         item.postType === 'image' ? 'Image' : 
                         'Post';
      
      const dynamicStyles = {
        mediaContainer: { ...styles.mediaContainer, height: mediaHeight },
        thumbnailPlaceholder: { ...styles.thumbnailPlaceholder, height: mediaHeight },
      };

      return (
        <View style={dynamicStyles.mediaContainer}>
          <View style={dynamicStyles.thumbnailPlaceholder}>
            <Text style={styles.thumbnailText}>{displayType}</Text>
          </View>
        </View>
      );
    }
  };

  // Render video item
  const renderVideoItem = ({ item, index }) => (
    <View style={styles.videoItem}>
      <View style={styles.videoHeader}>
        <View style={styles.videoInfo}>
          <Text style={styles.videoTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.videoDate}>
            {new Date(item.createdAt).toLocaleDateString()}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => deletePost(item._id)}
        >
          <Text style={styles.deleteButtonText}>×</Text>
        </TouchableOpacity>
      </View>

      {renderMediaPreview(item)}

      <View style={styles.videoDetails}>
        <Text style={styles.hashtag}>#{item.hastag}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {item.description}
        </Text>
        <View style={styles.statsContainer}>
          <Text style={styles.stats}>
            ❤️{item.likes?.length || 0}
          </Text>
          <Text style={styles.postType}>
            {item.postType?.toUpperCase()}
          </Text>
        </View>
      </View>
    </View>
  );

  // Render footer with loading indicator
  const renderFooter = () => {
    if (!loading) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#4285F4" />
        <Text style={styles.loadingText}>Loading more posts...</Text>
      </View>
    );
  };

  // Render empty state
  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>No Videos Yet</Text>
      <Text style={styles.emptySubtitle}>
        Start creating amazing content for your audience
      </Text>
      <TouchableOpacity style={styles.addFirstButton} onPress={navigateToAdd}>
        <Text style={styles.addFirstButtonText}>Add Your First Video</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <Header heading="My Videos" elevation backType="home">
      <View style={styles.container}>
        {/* Add Button */}
        <TouchableOpacity style={styles.addButton} onPress={navigateToAdd}>
          <Text style={styles.addButtonText}>+ Add New Video</Text>
        </TouchableOpacity>

        {/* Videos List */}
        <FlatList
          data={explorePosts}
          renderItem={renderVideoItem}
          keyExtractor={(item, index) => `${item._id}-${index}`}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.1}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={!loading ? renderEmpty : null}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
        />
      </View>
    </Header>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  addButton: {
    backgroundColor: COLORS.primary,
    margin: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  addButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "600",
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  videoItem: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  videoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    paddingBottom: 8,
  },
  videoInfo: {
    flex: 1,
  },
  videoTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  videoDate: {
    fontSize: 12,
    color: "#666",
  },
  deleteButton: {
    backgroundColor: "#ff4444",
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  mediaContainer: {
    width: "100%",
    height: 280,
    backgroundColor: "#e0e0e0",
    borderRadius: 12,
  },
  videoContainer: {
    position: "relative",
    width: "100%",
    height: 280,
  },
  mediaPreview: {
    width: "100%",
    height: 280,
    backgroundColor: "#e0e0e0",
  },
  thumbnail: {
    width: "100%",
    height: 280,
    backgroundColor: "#e0e0e0",
  },
  thumbnailContainer: {
    position: "relative",
    width: "100%",
    height: 280,
  },
  playButtonOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  thumbnailPlaceholder: {
    width: "100%",
    height: 280,
    backgroundColor: "#e0e0e0",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnailText: {
    color: "#666",
    fontSize: 16,
    marginTop: 8,
  },
  playIcon: {
    fontSize: 40,
    color: COLORS.white,
    marginBottom: 8,
  },
  videoDetails: {
    padding: 16,
  },
  hashtag: {
    fontSize: 14,
    color: "#4285F4",
    fontWeight: "500",
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: "#333",
    lineHeight: 20,
    marginBottom: 12,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  stats: {
    fontSize: 12,
    color: "#666",
  },
  postType: {
    fontSize: 12,
    color: "#4285F4",
    fontWeight: "500",
    backgroundColor: "#f0f4ff",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  footerLoader: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20,
  },
  loadingText: {
    marginLeft: 8,
    color: "#666",
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
    paddingHorizontal: 40,
  },
  addFirstButton: {
    backgroundColor: "#c92f38",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addFirstButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
