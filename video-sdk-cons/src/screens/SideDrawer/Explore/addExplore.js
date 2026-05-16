import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
  Image,
} from "react-native";
import ImagePicker from "react-native-image-crop-picker";
import Header from "../../../components/Header";
import { showToast } from "../../../utils/functions/commons";
import { _post } from "../../../constants/Networking";
import axiosInstance from "../../../utils/axios";
import { COLORS } from "../../../utils/constants";


export default function AddExplore({ navigation }) {
  const [formData, setFormData] = useState({
    title: "",
    hastag: "",
    description: "",
  });
  const [postType, setPostType] = useState("image");
  const [mediaFiles, setMediaFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Validation function
  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Please enter title";
    }

    if (!formData.hastag.trim()) {
      newErrors.hastag = "Add hashtag";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Add description";
    }

    if (mediaFiles.length === 0) {
      newErrors.media = postType === "video"? "Please add at least one video" : "Please add at least one image";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle input changes
  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  // Handle media selection
  const handleMediaSelection = () => {
    const options = {
      mediaType: postType === "video" ? "video" : "photo",
      quality: 0.8,
      maxWidth: 1920,
      maxHeight: 1920,
      selectionLimit: 1,
    };

    ImagePicker.openPicker({
      mediaType: postType === "video" ? "video" : "photo",
      quality: 0.8,
      width: 1920,
      height: 1920,
      cropping: false,
    }).then((response) => {
      const newFiles = [{
        uri: response.path,
        type: response.mime,
        name: response.filename || `${postType}_${Date.now()}.${postType === "video" ? "mp4" : "png"}`,
        fileSize: response.size,
      }];
      setMediaFiles(newFiles);
    }).catch((error) => {
      if (error.code !== 'E_PICKER_CANCELLED') {
        console.log('ImagePicker Error:', error);
      }
    });
  };

  // Remove media file
  const removeMediaFile = (index) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Submit form
  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const formDataToSend = new FormData();
      
      // Add text fields
      formDataToSend.append("title", formData.title);
      formDataToSend.append("hastag", formData.hastag);
      formDataToSend.append("description", formData.description);
      formDataToSend.append("postType", postType);
      formDataToSend.append("isScheduled", "false");
      // Note: consultantId is automatically added by the backend from the authenticated user

      // Add media files - express-fileupload expects files to be appended with the same field name
      mediaFiles.forEach((file, index) => {
        const fileObject = {
          uri: Platform.OS === 'ios' ? file.uri.replace('file://', '') : file.uri,
          type: file.type || (postType === "video" ? 'video/mp4' : 'image/jpeg'),
          name: file.name || `${postType}_${Date.now()}.${postType === "video" ? "mp4" : "jpg"}`,
        };
        formDataToSend.append("exploreMedia", fileObject);
      });

      // Use the consultant-specific explore endpoint
      const response = await axiosInstance.post("/v1/cons/explore/add", formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      if (response?.code === 200) {
        showToast(response.message || "Explore post added successfully", "success");
        // Reset form
        setFormData({ title: "", hastag: "", description: "" });
        setMediaFiles([]);
        setPostType("image");
        setErrors({});
        // Navigate back to explore list
        navigation.goBack();
      } else {
        showToast(response?.message || "Failed to add explore post", "error");
      }
    } catch (error) {
      showToast(error.message || "An error occurred while submitting", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Header heading="Add Explore" elevation backType="none">
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Title Input */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Title *</Text>
          <TextInput
            style={[styles.input, errors.title && styles.inputError]}
            value={formData.title}
            onChangeText={(value) => handleInputChange("title", value)}
            placeholder="Enter title"
            maxLength={30}
          />
          {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}
        </View>

        {/* Hashtag Input */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Hashtag *</Text>
          <TextInput
            style={[styles.input, errors.hastag && styles.inputError]}
            value={formData.hastag}
            onChangeText={(value) => handleInputChange("hastag", value)}
            placeholder="Add hashtag"
          />
          {errors.hastag && <Text style={styles.errorText}>{errors.hastag}</Text>}
        </View>

        {/* Description Input */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Description *</Text>
          <TextInput
            style={[styles.textArea, errors.description && styles.inputError]}
            value={formData.description}
            onChangeText={(value) => handleInputChange("description", value)}
            placeholder="Write here..."
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
          {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}
        </View>

        {/* Post Type Selection */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Post Type *</Text>
          <View style={styles.radioContainer}>
            <TouchableOpacity
              style={[styles.radioOption, postType === "image" && styles.radioSelected]}
              onPress={() => setPostType("image")}
            >
              <Text style={[styles.radioText, postType === "image" && styles.radioTextSelected]}>
                Image
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.radioOption, postType === "video" && styles.radioSelected]}
              onPress={() => setPostType("video")}
            >
              <Text style={[styles.radioText, postType === "video" && styles.radioTextSelected]}>
                Video
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        {/* Media Upload */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            {postType === "video" ? "Video" : "Image"} *
          </Text>
          <TouchableOpacity
            style={[styles.uploadButton, errors.media && styles.inputError]}
            onPress={handleMediaSelection}
          >
            <Text style={styles.uploadButtonText}>
              {mediaFiles.length > 0 
                ? `Change ${postType === "video" ? "Video" : "Image"}` 
                : `Select ${postType === "video" ? "Video" : "Image"}`}
            </Text>
          </TouchableOpacity>
          {errors.media && <Text style={styles.errorText}>{errors.media}</Text>}

          {/* Media Preview */}
          {mediaFiles.length > 0 && (
            <View style={styles.mediaPreview}>
              <Text style={styles.mediaCount}>
                Selected {postType === "video" ? "Video" : "Image"} ({mediaFiles.length} file)
              </Text>
              {mediaFiles.map((file, index) => (
                <View key={index} style={styles.mediaItem}>
                  <TouchableOpacity
                    style={styles.removeMediaButton}
                    onPress={() => removeMediaFile(index)}
                  >
                    <Text style={styles.removeMediaButtonText}>×</Text>
                  </TouchableOpacity>
                  
                  <Text style={styles.mediaFileName} numberOfLines={1}>
                    {file.name}
                  </Text>
                  
                  {postType === "image" ? (
                    <Image
                      source={{ uri: file.uri }}
                      style={styles.mediaThumbnail}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.videoPlaceholder}>
                      <Text style={styles.videoPlaceholderText}>Video</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? "Saving..." : "Save"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </Header>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 16,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: "#fff",
  },
  textArea: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: "#fff",
    height: 100,
  },
  inputError: {
    borderColor: "#ff4444",
  },
  errorText: {
    color: "#ff4444",
    fontSize: 12,
    marginTop: 4,
  },
  radioContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  radioOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 20,
    marginRight: 10,
    marginBottom: 10,
    backgroundColor: "#fff",
  },
  radioSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  radioText: {
    fontSize: 14,
    color: "#333",
  },
  radioTextSelected: {
    color: "#fff",
  },
  uploadButton: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#f8f9ff",
  },
  uploadButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "500",
  },
  audioPreview: {
    marginTop: 10,
    padding: 12,
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
  },
  audioFileName: {
    fontSize: 14,
    color: "#333",
    marginBottom: 4,
  },
  audioDuration: {
    fontSize: 12,
    color: "#666",
    marginBottom: 8,
  },
  removeButton: {
    alignSelf: "flex-start",
    backgroundColor: "#ff4444",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  removeButtonText: {
    color: "#fff",
    fontSize: 12,
  },
  mediaPreview: {
    marginTop: 10,
  },
  mediaCount: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
  },
  mediaItem: {
    position: "relative",
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 10,
    backgroundColor: "#f9f9f9",
  },
  removeMediaButton: {
    position: "absolute",
    top: 5,
    right: 5,
    backgroundColor: "#ff4444",
    width: 25,
    height: 25,
    borderRadius: 12.5,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  removeMediaButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  mediaFileName: {
    fontSize: 12,
    color: "#666",
    marginBottom: 5,
  },
  mediaThumbnail: {
    width: "100%",
    height: 140,
    borderRadius: 4,
  },
  videoPlaceholder: {
    width: "100%",
    height: 140,
    backgroundColor: "#e0e0e0",
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  videoPlaceholderText: {
    color: "#666",
    fontSize: 16,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  submitButtonDisabled: {
    backgroundColor: "#ccc",
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});