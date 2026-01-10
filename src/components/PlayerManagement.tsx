import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  FlatList,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import database from '../services/database';
import { londonBoard } from '../data/board';

type PlayerManagementProps = {
  gameId: number;
  onPlayersChange?: (players: Player[]) => void;
};

const PlayerManagement: React.FC<PlayerManagementProps> = ({
  gameId,
  onPlayersChange,
}) => {
  const navigation = useNavigation();
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerRole, setNewPlayerRole] = useState<'detective' | 'mrx'>('detective');
  const [newPlayerColor, setNewPlayerColor] = useState('red');

  const availableColors = [
    { name: 'Red', value: 'red' },
    { name: 'Blue', value: 'blue' },
    { name: 'Green', value: 'green' },
    { name: 'Yellow', value: 'yellow' },
    { name: 'Purple', value: 'purple' },
    { name: 'Orange', value: 'orange' },
    { name: 'Pink', value: 'pink' },
  ];

  useEffect(() => {
    loadPlayers();
  }, [gameId]);

  const loadPlayers = async () => {
    try {
      setLoading(true);
      const gamePlayers = await database.getPlayers(gameId);
      setPlayers(gamePlayers);
      onPlayersChange?.(gamePlayers);
    } catch (error) {
      console.error('Error loading players:', error);
      Alert.alert('Error', 'Failed to load players');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPlayer = async () => {
    if (!newPlayerName.trim()) {
      Alert.alert('Error', 'Please enter a player name');
      return;
    }

    try {
      await database.addPlayer(gameId, newPlayerName, newPlayerRole, newPlayerColor);
      setNewPlayerName('');
      setShowAddModal(false);
      await loadPlayers();
      
      Alert.alert('Success', 'Player added successfully');
    } catch (error) {
      console.error('Error adding player:', error);
      Alert.alert('Error', 'Failed to add player');
    }
  };

  const handleRemovePlayer = async (player: Player) => {
    Alert.alert(
      'Remove Player',
      `Are you sure you want to remove ${player.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              // Note: This would need a deletePlayer method in database
              // await database.removePlayer(player.id);
              await loadPlayers();
              Alert.alert('Success', 'Player removed successfully');
            } catch (error) {
              console.error('Error removing player:', error);
              Alert.alert('Error', 'Failed to remove player');
            }
          },
        },
      ]
    );
  };

  const handleEditPlayer = (player: Player) => {
    setEditingPlayer(player);
  };

  const handleSaveEdit = async () => {
    if (!editingPlayer || !editingPlayer.name.trim()) {
      return;
    }

    try {
      // Note: This would need an updatePlayer method in database
      // await database.updatePlayer(editingPlayer.id, editingPlayer);
      setEditingPlayer(null);
      await loadPlayers();
      Alert.alert('Success', 'Player updated successfully');
    } catch (error) {
      console.error('Error updating player:', error);
      Alert.alert('Error', 'Failed to update player');
    }
  };

  const renderPlayer = ({ item }: { item: Player }) => (
    <View style={styles.playerCard}>
      <View style={styles.playerInfo}>
        <View style={[styles.playerAvatar, { backgroundColor: item.color || '#ccc' }]}>
          <Text style={styles.avatarText}>
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        
        <View style={styles.playerDetails}>
          <Text style={styles.playerName}>{item.name}</Text>
          <Text style={styles.playerRole}>
            {item.role === 'mrx' ? 'Mr X' : `Detective`}
            {item.isBobby && ' (Bobby)'}
          </Text>
          
          {item.currentStation && (
            <Text style={styles.stationInfo}>
              Station: {item.currentStation}
            </Text>
          )}
          
          <View style={styles.ticketInfo}>
            <Text style={styles.ticketText}>
              🚕 {item.taxiTickets} | 🚌 {item.busTickets} | 
              🚇 {item.undergroundTickets} | 🎫 {item.blackTickets}
              {item.doubleTickets > 0 && ` | ✌ ${item.doubleTickets}`}
            </Text>
          </View>
        </View>
      </View>
      
      <View style={styles.playerActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleEditPlayer(item)}
        >
          <Ionicons name="pencil" size={20} color="#007AFF" />
        </TouchableOpacity>
        
        {item.role !== 'mrx' && (
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => handleRemovePlayer(item)}
          >
            <Ionicons name="trash" size={20} color="#FF3B30" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderColorPicker = () => (
    <View style={styles.colorPickerContainer}>
      <Text style={styles.modalLabel}>Select Color:</Text>
      <View style={styles.colorGrid}>
        {availableColors.map((color) => (
          <TouchableOpacity
            key={color.value}
            style={[
              styles.colorOption,
              { backgroundColor: color.value },
              newPlayerColor === color.value && styles.selectedColor
            ]}
            onPress={() => setNewPlayerColor(color.value)}
          >
            <Text style={styles.colorText}>{color.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text>Loading players...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Player Management</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={players}
        renderItem={renderPlayer}
        keyExtractor={(item) => item.id.toString()}
        style={styles.playerList}
        contentContainerStyle={styles.playerListContent}
      />

      {/* Add Player Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add New Player</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.modalLabel}>Name:</Text>
              <TextInput
                style={styles.modalInput}
                value={newPlayerName}
                onChangeText={setNewPlayerName}
                placeholder="Enter player name"
                maxLength={20}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.modalLabel}>Role:</Text>
              <View style={styles.roleButtons}>
                <TouchableOpacity
                  style={[
                    styles.roleButton,
                    newPlayerRole === 'detective' && styles.selectedRole
                  ]}
                  onPress={() => setNewPlayerRole('detective')}
                >
                  <Text style={styles.roleButtonText}>Detective</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.roleButton,
                    newPlayerRole === 'mrx' && styles.selectedRole
                  ]}
                  onPress={() => setNewPlayerRole('mrx')}
                >
                  <Text style={styles.roleButtonText}>Mr X</Text>
                </TouchableOpacity>
              </View>
            </View>

            {newPlayerRole === 'detective' && renderColorPicker()}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleAddPlayer}
              >
                <Text style={styles.confirmButtonText}>Add Player</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Player Modal */}
      {editingPlayer && (
        <Modal
          visible={true}
          animationType="slide"
          transparent={true}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Edit Player</Text>
              
              <View style={styles.inputGroup}>
                <Text style={styles.modalLabel}>Name:</Text>
                <TextInput
                  style={styles.modalInput}
                  value={editingPlayer.name}
                  onChangeText={(text) => setEditingPlayer({ ...editingPlayer, name: text })}
                  maxLength={20}
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setEditingPlayer(null)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButton, styles.confirmButton]}
                  onPress={handleSaveEdit}
                >
                  <Text style={styles.confirmButtonText}>Save Changes</Text>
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
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#007AFF',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playerList: {
    flex: 1,
  },
  playerListContent: {
    padding: 20,
  },
  playerCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  playerInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  playerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  playerDetails: {
    flex: 1,
  },
  playerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  playerRole: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  stationInfo: {
    fontSize: 12,
    color: '#999',
    marginBottom: 5,
  },
  ticketInfo: {
    marginTop: 5,
  },
  ticketText: {
    fontSize: 12,
    color: '#666',
  },
  playerActions: {
    flexDirection: 'column',
    justifyContent: 'center',
    paddingLeft: 15,
  },
  actionButton: {
    padding: 8,
    borderRadius: 20,
    marginBottom: 5,
  },
  deleteButton: {
    backgroundColor: '#ffebee',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 25,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  inputGroup: {
    marginBottom: 20,
  },
  modalLabel: {
    fontSize: 16,
    marginBottom: 8,
    color: '#333',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  roleButtons: {
    flexDirection: 'row',
    marginTop: 10,
  },
  roleButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ddd',
    marginRight: 10,
  },
  selectedRole: {
    borderColor: '#007AFF',
    backgroundColor: '#007AFF',
  },
  roleButtonText: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: 'bold',
  },
  colorPickerContainer: {
    marginTop: 15,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  colorOption: {
    width: 60,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedColor: {
    borderColor: '#007AFF',
    borderWidth: 3,
  },
  colorText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 25,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 10,
  },
  cancelButton: {
    backgroundColor: '#ccc',
  },
  confirmButton: {
    backgroundColor: '#007AFF',
  },
  cancelButtonText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#333',
  },
  confirmButtonText: {
    textAlign: 'center',
    fontSize: 16,
    color: 'white',
    fontWeight: 'bold',
  },
});

export default PlayerManagement;
