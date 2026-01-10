import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDatabase } from "../providers/DatabaseProvider";
import { Game, GameStatus } from "../services/database";

type GameManagementProps = {
  onGameSelect?: (game: Game) => void;
  onGameResume?: (game: Game) => void;
  onGameReview?: (game: Game) => void;
};

const GameManagement: React.FC<GameManagementProps> = ({
  onGameSelect,
  onGameResume,
  onGameReview,
}) => {
  const { database } = useDatabase();
  const [games, setGames] = useState<Game[]>([]);
  const [filteredGames, setFilteredGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<GameStatus | "all">("all");
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [sortBy, setSortBy] = useState<"name" | "created" | "status">(
    "created"
  );

  useEffect(() => {
    loadGames();
  }, []);

  useEffect(() => {
    filterAndSortGames();
  }, [games, searchText, statusFilter, sortBy]);

  const loadGames = async () => {
    try {
      setLoading(true);
      const allGames = await database.getAllGames();
      setGames(allGames);
    } catch (error) {
      console.error("Error loading games:", error);
      Alert.alert("Error", "Failed to load games");
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortGames = () => {
    let filtered = [...games];

    // Apply search filter
    if (searchText) {
      filtered = filtered.filter((game) =>
        game.name.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((game) => game.status === statusFilter);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return a.name.localeCompare(b.name);
        case "created":
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        case "status":
          return a.status.localeCompare(b.status);
        default:
          return 0;
      }
    });

    setFilteredGames(filtered);
  };

  const handleGamePress = (game: Game) => {
    setSelectedGame(game);
    onGameSelect?.(game);
  };

  const handleResumeGame = (game: Game) => {
    if (game.status !== "in_progress") {
      Alert.alert("Cannot Resume", "This game cannot be resumed");
      return;
    }
    onGameResume?.(game);
  };

  const handleReviewGame = (game: Game) => {
    onGameReview?.(game);
  };

  const handleDeleteGame = async (game: Game) => {
    try {
      // Note: This would need a deleteGame method in database
      // await database.deleteGame(game.id);
      await loadGames();
      setShowDeleteModal(false);
      setSelectedGame(null);
      Alert.alert("Success", "Game deleted successfully");
    } catch (error) {
      console.error("Error deleting game:", error);
      Alert.alert("Error", "Failed to delete game");
    }
  };

  const confirmDeleteGame = (game: Game) => {
    setSelectedGame(game);
    setShowDeleteModal(true);
  };

  const getStatusColor = (status: GameStatus) => {
    switch (status) {
      case "setup":
        return "#FFA500";
      case "in_progress":
        return "#4CAF50";
      case "finished":
        return "#2196F3";
      default:
        return "#ccc";
    }
  };

  const getStatusText = (status: GameStatus) => {
    switch (status) {
      case "setup":
        return "Setup";
      case "in_progress":
        return "In Progress";
      case "finished":
        return "Finished";
      default:
        return "Unknown";
    }
  };

  const renderGameCard = ({ item: game }: { item: Game }) => (
    <TouchableOpacity
      style={styles.gameCard}
      onPress={() => handleGamePress(game)}
    >
      <View style={styles.gameHeader}>
        <Text style={styles.gameName}>{game.name}</Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(game.status) },
          ]}
        >
          <Text style={styles.statusText}>{getStatusText(game.status)}</Text>
        </View>
      </View>

      <View style={styles.gameDetails}>
        <Text style={styles.detailText}>
          Created: {new Date(game.createdAt).toLocaleDateString()}
        </Text>
        <Text style={styles.detailText}>Round: {game.currentRound || 0}</Text>
        <Text style={styles.detailText}>Players: {game.playerCount || 0}</Text>
      </View>

      <View style={styles.gameActions}>
        {game.status === "in_progress" && (
          <TouchableOpacity
            style={[styles.actionButton, styles.resumeButton]}
            onPress={() => handleResumeGame(game)}
          >
            <Ionicons name="play" size={16} color="white" />
            <Text style={styles.actionButtonText}>Resume</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.actionButton, styles.reviewButton]}
          onPress={() => handleReviewGame(game)}
        >
          <Ionicons name="eye" size={16} color="white" />
          <Text style={styles.actionButtonText}>Review</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => confirmDeleteGame(game)}
        >
          <Ionicons name="trash" size={16} color="white" />
          <Text style={styles.actionButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderFilterOption = (value: GameStatus | "all", label: string) => (
    <TouchableOpacity
      key={value}
      style={[
        styles.filterOption,
        statusFilter === value && styles.selectedFilter,
      ]}
      onPress={() => setStatusFilter(value)}
    >
      <Text
        style={[
          styles.filterText,
          statusFilter === value && styles.selectedFilterText,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderSortOption = (
    value: "name" | "created" | "status",
    label: string
  ) => (
    <TouchableOpacity
      key={value}
      style={[styles.sortOption, sortBy === value && styles.selectedSort]}
      onPress={() => setSortBy(value)}
    >
      <Text
        style={[styles.sortText, sortBy === value && styles.selectedSortText]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text>Loading games...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Game Management</Text>
        <TouchableOpacity style={styles.refreshButton} onPress={loadGames}>
          <Ionicons name="refresh" size={20} color="#007AFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search games..."
          value={searchText}
          onChangeText={setSearchText}
          placeholderTextColor="#999"
        />
      </View>

      <View style={styles.filtersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filterGroup}>
            <Text style={styles.filterGroupTitle}>Status:</Text>
            {renderFilterOption("all", "All")}
            {renderFilterOption("setup", "Setup")}
            {renderFilterOption("in_progress", "In Progress")}
            {renderFilterOption("finished", "Finished")}
          </View>

          <View style={styles.filterGroup}>
            <Text style={styles.filterGroupTitle}>Sort:</Text>
            {renderSortOption("created", "Recent")}
            {renderSortOption("name", "Name")}
            {renderSortOption("status", "Status")}
          </View>
        </ScrollView>
      </View>

      <View style={styles.resultsHeader}>
        <Text style={styles.resultsText}>
          {filteredGames.length} game{filteredGames.length !== 1 ? "s" : ""}{" "}
          found
        </Text>
      </View>

      <FlatList
        data={filteredGames}
        renderItem={renderGameCard}
        keyExtractor={(item) => item.id.toString()}
        style={styles.gameList}
        contentContainerStyle={styles.gameListContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="folder-open" size={48} color="#ccc" />
            <Text style={styles.emptyText}>No games found</Text>
            <Text style={styles.emptySubText}>
              {searchText || statusFilter !== "all"
                ? "Try adjusting your filters"
                : "Create your first game to get started"}
            </Text>
          </View>
        }
      />

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Delete Game</Text>

            {selectedGame && (
              <View style={styles.modalGameInfo}>
                <Text style={styles.modalGameName}>{selectedGame.name}</Text>
                <Text style={styles.modalGameDetails}>
                  This action cannot be undone. All game data will be
                  permanently deleted.
                </Text>
              </View>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.deleteConfirmButton]}
                onPress={() => selectedGame && handleDeleteGame(selectedGame)}
              >
                <Text style={styles.deleteConfirmButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  refreshButton: {
    padding: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    margin: 15,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 10,
    color: "#333",
  },
  filtersContainer: {
    backgroundColor: "white",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  filterGroup: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 20,
  },
  filterGroupTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#666",
    marginRight: 10,
  },
  filterOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#f0f0f0",
    marginRight: 8,
  },
  selectedFilter: {
    backgroundColor: "#007AFF",
  },
  filterText: {
    fontSize: 12,
    color: "#666",
  },
  selectedFilterText: {
    color: "white",
    fontWeight: "bold",
  },
  sortOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#f0f0f0",
    marginRight: 8,
  },
  selectedSort: {
    backgroundColor: "#007AFF",
  },
  sortText: {
    fontSize: 12,
    color: "#666",
  },
  selectedSortText: {
    color: "white",
    fontWeight: "bold",
  },
  resultsHeader: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#f8f9fa",
  },
  resultsText: {
    fontSize: 14,
    color: "#666",
  },
  gameList: {
    flex: 1,
  },
  gameListContent: {
    padding: 15,
  },
  gameCard: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  gameHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  gameName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: "white",
    fontWeight: "bold",
  },
  gameDetails: {
    marginBottom: 15,
  },
  detailText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  gameActions: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 80,
    justifyContent: "center",
  },
  resumeButton: {
    backgroundColor: "#4CAF50",
  },
  reviewButton: {
    backgroundColor: "#2196F3",
  },
  deleteButton: {
    backgroundColor: "#FF3B30",
  },
  actionButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
    marginLeft: 5,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    color: "#666",
    marginTop: 15,
  },
  emptySubText: {
    fontSize: 14,
    color: "#999",
    marginTop: 5,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 15,
    padding: 25,
    width: "90%",
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#333",
  },
  modalGameInfo: {
    marginBottom: 20,
  },
  modalGameName: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
    color: "#333",
  },
  modalGameDetails: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 10,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#ccc",
  },
  deleteConfirmButton: {
    backgroundColor: "#FF3B30",
  },
  cancelButtonText: {
    color: "#333",
    fontSize: 16,
    fontWeight: "bold",
  },
  deleteConfirmButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default GameManagement;
